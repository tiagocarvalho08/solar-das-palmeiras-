import { Injectable, Logger, BadRequestException, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Process } from "./entities/process.entity";
import { Step } from "./entities/step.entity";
import { ProcessExecution } from "./entities/process-execution.entity";
import { StepExecution } from "./entities/step-execution.entity";
import { EventLog } from "./entities/event-log.entity";
import { ApprovalQueue } from "./entities/approval-queue.entity";
import { QueueChat } from "./entities/queue-chat.entity";
import { AiAgentsConfigService } from "./ai-agents-config.service";
import { McpGatewayService } from "./mcp-gateway.service";
import OpenAI from "openai";

@Injectable()
export class AiAgentsService {
    private readonly logger = new Logger(AiAgentsService.name);

    constructor(
        @InjectRepository(Process)
        private readonly processRepo: Repository<Process>,
        @InjectRepository(Step)
        private readonly stepRepo: Repository<Step>,
        @InjectRepository(ProcessExecution)
        private readonly processExecRepo: Repository<ProcessExecution>,
        @InjectRepository(StepExecution)
        private readonly stepExecRepo: Repository<StepExecution>,
        @InjectRepository(EventLog)
        private readonly eventLogRepo: Repository<EventLog>,
        @InjectRepository(ApprovalQueue)
        private readonly approvalRepo: Repository<ApprovalQueue>,
        @InjectRepository(QueueChat)
        private readonly chatRepo: Repository<QueueChat>,
        private readonly configService: AiAgentsConfigService,
        private readonly mcpGateway: McpGatewayService
    ) {}

    /**
     * Inicia a execução de um processo
     */
    async startProcessExecution(processId: string): Promise<ProcessExecution> {
        const process = await this.processRepo.findOne({
            where: { id: processId, status: "Ativo" },
            relations: ["steps"]
        });

        if (!process) {
            throw new BadRequestException("Processo não encontrado ou não está ativo.");
        }
        if (!process.steps || process.steps.length === 0) {
            throw new BadRequestException("O processo selecionado não possui etapas configuradas.");
        }

        // Ordenar as etapas
        const sortedSteps = process.steps.sort((a, b) => a.order - b.order);
        const firstStep = sortedSteps[0];

        // 1. Criar execução do processo
        const execution = this.processExecRepo.create({
            processId: process.id,
            currentStepId: firstStep.id,
            status: "running"
        });
        const savedExec = await this.processExecRepo.save(execution);

        // Registrar Log
        const logId = `EV-${Math.floor(1000 + Math.random() * 9000)}`;
        await this.eventLogRepo.save(
            this.eventLogRepo.create({
                eventId: logId,
                agent: "ERP",
                eventDescription: `Iniciando execução do processo '${process.name}'.`,
                client: "Sistema Principal",
                origin: "Trigger Manual",
                status: "Executado",
                processExecutionId: savedExec.id
            })
        );

        // Executar a primeira etapa de forma assíncrona
        this.runStepExecution(savedExec.id, firstStep.id).catch((err) => {
            this.logger.error(`Falha ao rodar etapa ${firstStep.id}: ${err.message}`);
        });

        return savedExec;
    }

    /**
     * Executa fisicamente uma etapa usando a OpenAI
     */
    async runStepExecution(processExecId: string, stepId: string, chatHistory: any[] = []): Promise<void> {
        const execution = await this.processExecRepo.findOne({
            where: { id: processExecId },
            relations: ["process"]
        });
        const step = await this.stepRepo.findOneBy({ id: stepId });

        if (!execution || !step) {
            this.logger.warn(`Execução ${processExecId} ou Etapa ${stepId} não encontradas.`);
            return;
        }

        // 1. Instanciar OpenAI
        const apiKey = await this.configService.getOpenAiApiKey();
        if (!apiKey) {
            this.logger.error("Chave da API da OpenAI não configurada.");
            await this.updateExecutionStatusToFailed(processExecId, "Chave da API OpenAI não configurada.");
            return;
        }
        const modelName = await this.configService.getOpenAiModel();
        const openai = new OpenAI({ apiKey });

        // 2. Criar ou recuperar StepExecution
        let stepExec = await this.stepExecRepo.findOne({
            where: { processExecutionId: processExecId, stepId, status: "running" }
        });
        if (!stepExec) {
            stepExec = this.stepExecRepo.create({
                processExecutionId: processExecId,
                stepId,
                status: "running",
                promptInput: step.prompt
            });
            stepExec = await this.stepExecRepo.save(stepExec);
        }

        // Se for etapa manual
        if (step.prompt === "MANUAL") {
            if (!chatHistory || chatHistory.length === 0) {
                // Primeira execução: pausar imediatamente e criar pendência
                const cleanDesc = step.description || "Por favor, conclua a tarefa manual correspondente.";
                const mockResponse = {
                    status: "waiting_approval",
                    proposed_action: `Etapa Manual Pendente: ${cleanDesc}`,
                    confidence: 100,
                    action_type: "confirmar_rejeitar",
                    suggested_payload: {}
                };
                await this.processAiResponse(JSON.stringify(mockResponse), processExecId, stepExec.id);
                return;
            }
        }

        try {
            // Instruções System para forçar comportamento do agente de responder JSON conforme o contrato
            let systemPrompt = "";
            if (step.prompt === "MANUAL") {
                systemPrompt = `Você é um agente cognitivo de suporte Mitfokus auxiliando o operador humano na execução da etapa manual '${step.name}'.
A descrição da tarefa manual é: "${step.description || "Nenhuma descrição fornecida"}".
O operador humano está interagindo com você pelo chat de refinamento para tirar dúvidas ou pedir ajuda nas tarefas.
Você deve instruir, tirar dúvidas e usar suas ferramentas (como drive, email, etc) sob comando dele.

Formato de resposta (responda OBRIGATORIAMENTE um JSON puro):
{
  "status": "waiting_approval",
  "proposed_action": "Sua resposta com as explicações ou confirmação da ferramenta executada para o operador no chat.",
  "confidence": 100,
  "action_type": "conversar"
}`;
            } else {
                systemPrompt = `Você é um agente cognitivo corporativo da Mitfokus executando a etapa '${step.name}'.
Seu objetivo é processar a instrução fornecida utilizando as ferramentas disponíveis. 

IMPORTANTE - DIÁLOGO E INTERAÇÕES NO CHAT:
- Se houver histórico de diálogo (mensagens de chat do operador) e a última mensagem do operador contiver perguntas, pedidos de explicação, dúvidas ou solicitações de listagem (como "liste todos...", "só esse está vencendo?", "quais são os e-mails?"), você DEVE obrigatoriamente responder de forma textual no chat explicando, tirando a dúvida ou listando os dados solicitados formatados com markdown.
- Nesses casos de dúvidas ou diálogo, você NÃO DEVE disparar ferramentas físicas automáticas de e-mail ou gravação de arquivos de forma independente. Responda amigavelmente com o status "waiting_approval" e "action_type" igual a "conversar", colocando sua resposta detalhada no campo "proposed_action".

IMPORTANTE - EXECUÇÃO REAL DE AÇÕES:
1. Se a instrução do usuário (prompt da etapa) solicita que dados sejam gravados, salvos, que um arquivo seja criado/gerado, ou que uma lista/tabela seja escrita em uma planilha/documento no Google Drive, você NÃO DEVE apenas responder por texto sugerindo ou planejando que isso 'pode ser feito'. Você DEVE chamar a ferramenta física de escrita correspondente (ex: 'drive_write_file') para efetuar a ação.
2. Você pode realizar múltiplas chamadas de ferramentas em sequência nesta mesma etapa. Por exemplo, você pode primeiro ler uma pasta usando 'drive_list_files', analisar os nomes dos arquivos, estruturar o conteúdo e, em seguida, chamar 'drive_write_file' para salvar esses dados em um novo arquivo. 
3. Sempre execute todas as ações físicas necessárias para concluir o objetivo da etapa de ponta a ponta antes de retornar a resposta JSON final.

IMPORTANTE - DÚVIDAS, INCONSISTÊNCIAS OU INSTRUÇÕES INCOMPLETAS:
5. Se a instrução do usuário não estiver totalmente clara, se você tiver dúvidas sobre qual arquivo ou ação executar, ou se encontrar alguma inconsistência ou impedimento (ex: a instrução pede arquivos de texto, mas na pasta do Google Drive só existem arquivos PDF), você NÃO DEVE marcar a etapa como concluída ('prosseguir') nem responder em texto livre. Você DEVE obrigatoriamente retornar um JSON com status 'waiting_approval', definindo o campo 'action_type' como 'conversar' e descrevendo detalhadamente sua dúvida ou impedimento no campo 'proposed_action' para que o operador interaja com você no chat e forneça as orientações corretas.

Formatos de resposta aceitos (responda OBRIGATORIAMENTE um JSON puro, sem blocos de código markdown ou texto extra):

Se você concluiu toda a etapa com sucesso e sem dúvidas ou necessidade de aprovação:
{
  "status": "prosseguir",
  "output": "Breve descrição do resultado obtido e das ações físicas realizadas"
}

Se você precisa de uma decisão/orientação do operador, encontrou uma dúvida/impedimento, ou precisa de aprovação para uma ação de alto risco:
{
  "status": "waiting_approval",
  "proposed_action": "Sua pergunta, dúvida ou descrição da pendência/ação proposta (ex: 'Localizei apenas o arquivo Superman 2025.pdf na pasta. Deseja que eu leia o PDF ou deseja que eu aguarde outros arquivos?')",
  "confidence": 85,
  "action_type": "conversar",
  "suggested_payload": {
     "pendency": "Nenhum arquivo de texto localizado, apenas PDF"
  }
}
Responda APENAS o JSON puro. Não utilize blocos markdown (\`\`\`json).`;
            }

            const messages: any[] = [
                { role: "system", content: systemPrompt },
                { role: "user", content: step.prompt === "MANUAL" ? `O operador solicitou suporte na etapa manual '${step.name}'.` : step.prompt }
            ];

            if (chatHistory && chatHistory.length > 0) {
                chatHistory.forEach((c) => {
                    messages.push({
                        role: c.sender === "user" ? "user" : "assistant",
                        content: c.message
                    });
                });
            }

            // Mapear tools do MCP Gateway
            const tools = this.mcpGateway.listTools().map((t) => ({
                type: "function" as const,
                function: {
                    name: t.name,
                    description: t.description,
                    parameters: t.parameters
                }
            }));

            this.logger.log(`Chamando OpenAI para a etapa '${step.name}' com o modelo '${modelName}'`);
            this.logger.log(`[OpenAI REQUEST ENVIADO]:\n${JSON.stringify(messages, null, 2)}`);

            let response = await openai.chat.completions.create({
                model: modelName,
                messages,
                tools: tools.length > 0 ? tools : undefined
            });

            this.logger.log(`[OpenAI RESPOSTA INICIAL RECEBIDA]:\n${JSON.stringify(response.choices[0].message, null, 2)}`);

            let active = true;
            let currentMessage = response.choices[0].message;
            let iterations = 0;
            const maxIterations = 5;

            while (active && iterations < maxIterations) {
                iterations++;
                if (currentMessage.tool_calls && currentMessage.tool_calls.length > 0) {
                    const toolCalls = currentMessage.tool_calls;
                    const toolResults: any[] = [];
                    let hasPaused = false;

                    // Executar cada chamada de ferramenta solicitada pela OpenAI
                    for (const tc of toolCalls) {
                        const toolCallFunc = (tc as any).function;
                        const toolName = toolCallFunc.name;
                        const args = JSON.parse(toolCallFunc.arguments || "{}");

                        // Invocar ferramenta no MCP Gateway
                        const toolResult = await this.mcpGateway.callTool(toolName, args, processExecId, stepExec.id);

                        if (toolResult.status === "waiting_approval") {
                            this.logger.log(`Execução da tool '${toolName}' pausada para aprovação humana.`);
                            hasPaused = true;
                            break; // Se uma das tools pausa, interrompemos o fluxo síncrono da etapa
                        }

                        if (toolResult.status === "success") {
                            toolResults.push({
                                id: tc.id,
                                output: toolResult.output
                            });
                        } else {
                            throw new Error(`Falha na chamada de ferramenta do MCP: ${toolResult.message}`);
                        }
                    }

                    if (hasPaused) {
                        active = false;
                        return;
                    }

                    // Enviar o retorno de todas as ferramentas de volta para a OpenAI
                    messages.push(currentMessage);
                    for (const res of toolResults) {
                        messages.push({
                            role: "tool",
                            tool_call_id: res.id,
                            content: res.output
                        });
                    }

                    this.logger.log(`[OpenAI ITERAÇÃO REQUEST]: Enviando resposta da(s) ferramenta(s) de volta à OpenAI...`);
                    const nextResponse = await openai.chat.completions.create({
                        model: modelName,
                        messages,
                        tools: tools.length > 0 ? tools : undefined
                    });

                    currentMessage = nextResponse.choices[0].message;
                    this.logger.log(`[OpenAI ITERAÇÃO RESPONSE RECEBIDA]:\n${JSON.stringify(currentMessage, null, 2)}`);
                } else {
                    // Sem chamadas de ferramentas pendentes, processar resposta final
                    await this.processAiResponse(currentMessage.content || "", processExecId, stepExec.id);
                    active = false;
                }
            }

        } catch (error) {
            this.logger.error("Erro na execução da etapa:", error);
            await this.stepExecRepo.update(stepExec.id, {
                status: "failed",
                responseOutput: error.message
            });
            await this.updateExecutionStatusToFailed(processExecId, error.message);
        }
    }

    /**
     * Processa a resposta textual (preferencialmente JSON estruturado) do OpenAI
     */
    private async processAiResponse(content: string, processExecId: string, stepExecId: string) {
        this.logger.log(`Resposta da IA recebida para processamento: ${content}`);
        
        let parsed: any;
        try {
            // Limpa marcações markdown se a IA colocar
            const cleanContent = content.replace(/```json/g, "").replace(/```/g, "").trim();
            parsed = JSON.parse(cleanContent);
        } catch (e) {
            // Fallback caso a IA não devolva JSON estruturado
            // Assumimos que se a IA falou em texto livre, ela está relatando algo ao usuário ou falhou no formato.
            // Para não passar direto por etapas que não foram cumpridas, forçamos aprovação humana.
            parsed = {
                status: "waiting_approval",
                action_type: "conversar",
                proposed_action: content,
                output: content
            };
        }

        const stepExec = await this.stepExecRepo.findOneBy({ id: stepExecId });
        if (!stepExec) return;

        if (parsed.status === "waiting_approval") {
            // Verificar se já existe um item pendente para este stepExecId para reaproveitar
            let approvalItem = await this.approvalRepo.findOne({
                where: { stepExecutionId: stepExecId, status: "pending" }
            });

            let eventId: string;

            if (approvalItem) {
                eventId = approvalItem.eventId;
                approvalItem.proposedAction = parsed.proposed_action || "Operador precisa validar a ação sugerida pela IA.";
                approvalItem.confidence = parsed.confidence || 80;
                approvalItem.actionType = parsed.action_type || "confirmar_rejeitar";
                approvalItem.suggestedPayload = JSON.stringify(parsed.suggested_payload || {});
                await this.approvalRepo.save(approvalItem);
            } else {
                const eventNum = Math.floor(1000 + Math.random() * 9000);
                eventId = `EV-${eventNum}`;

                approvalItem = this.approvalRepo.create({
                    eventId,
                    processExecutionId: processExecId,
                    stepExecutionId: stepExecId,
                    proposedAction: parsed.proposed_action || "Operador precisa validar a ação sugerida pela IA.",
                    confidence: parsed.confidence || 80,
                    agentName: "AI Cognitive Agent",
                    status: "pending",
                    actionType: parsed.action_type || "confirmar_rejeitar",
                    suggestedPayload: JSON.stringify(parsed.suggested_payload || {})
                });
                const savedApproval = await this.approvalRepo.save(approvalItem);

                // Criar mensagem inicial no chat de refinamento vinda do Agente Cognitivo
                const initialChatMsg = this.chatRepo.create({
                    approvalQueueId: savedApproval.id,
                    sender: "ai",
                    message: savedApproval.proposedAction
                });
                await this.chatRepo.save(initialChatMsg);

                // Registra Log do Evento apenas se for novo card
                await this.eventLogRepo.save(
                    this.eventLogRepo.create({
                        eventId,
                        agent: "AI Agent",
                        eventDescription: `IA solicitou validação humana para a ação proposta: '${parsed.proposed_action}'`,
                        client: "Operação Cognitiva",
                        origin: "Processo",
                        status: "Aguardando",
                        processExecutionId: processExecId,
                        stepExecutionId: stepExecId
                    })
                );
            }

            // Atualiza status do processo e da etapa
            await this.processExecRepo.update(processExecId, { status: "paused_for_approval" });
            await this.stepExecRepo.update(stepExecId, {
                status: "waiting_approval",
                responseOutput: JSON.stringify(parsed)
            });
        } else {
            // Sucesso e progressão automática
            await this.stepExecRepo.update(stepExecId, {
                status: "completed",
                responseOutput: parsed.output || content
            });

            // Avançar para a próxima etapa do processo
            await this.moveToNextStep(processExecId, stepExec.stepId);
        }
    }

    /**
     * Avança para a próxima etapa na ordem sequencial
     */
    private async moveToNextStep(processExecId: string, currentStepId: string) {
        const execution = await this.processExecRepo.findOne({
            where: { id: processExecId },
            relations: ["process", "process.steps"]
        });

        if (!execution || !execution.process || !execution.process.steps) return;

        const steps = execution.process.steps.sort((a, b) => a.order - b.order);
        const currentIndex = steps.findIndex((s) => s.id === currentStepId);

        if (currentIndex !== -1 && currentIndex < steps.length - 1) {
            const nextStep = steps[currentIndex + 1];
            await this.processExecRepo.update(processExecId, {
                currentStepId: nextStep.id,
                updatedAt: new Date()
            });

            // Executar próxima etapa
            this.runStepExecution(processExecId, nextStep.id).catch((err) => {
                this.logger.error(`Falha ao rodar etapa ${nextStep.id}: ${err.message}`);
            });
        } else {
            // Processo concluído!
            await this.processExecRepo.update(processExecId, {
                status: "completed",
                updatedAt: new Date()
            });

            const logId = `EV-${Math.floor(1000 + Math.random() * 9000)}`;
            await this.eventLogRepo.save(
                this.eventLogRepo.create({
                    eventId: logId,
                    agent: "ERP",
                    eventDescription: `Processo '${execution.process.name}' concluído com sucesso. Todas as etapas finalizadas.`,
                    client: "Sistema Principal",
                    origin: "Workflow",
                    status: "Executado",
                    processExecutionId: processExecId
                })
            );
        }
    }

    /**
     * Processa a resposta do operador (aprovar ou rejeitar) na fila
     */
    async handleApprovalResponse(approvalId: string, status: "approved" | "rejected", comment?: string): Promise<any> {
        const approval = await this.approvalRepo.findOne({
            where: { id: approvalId },
            relations: ["processExecution", "stepExecution"]
        });

        if (!approval) throw new NotFoundException("Item da fila de aprovação não encontrado.");
        if (approval.status !== "pending") throw new BadRequestException("Este item já foi processado.");

        approval.status = status;
        await this.approvalRepo.save(approval);

        // Atualizar logs de auditoria
        const log = await this.eventLogRepo.findOneBy({ eventId: approval.eventId });
        if (log) {
            await this.eventLogRepo.update(log.id, {
                status: status === "approved" ? "Executado" : "Erro",
                humanAction: status === "approved" ? "Aprovado" : "Rejeitado",
                eventDescription: log.eventDescription + ` [Ação humana: ${status === "approved" ? "Aprovada" : "Rejeitada"}. Comentário: ${comment || "nenhum"}]`
            });
        }

        if (status === "approved") {
            // Se o item aprovado foi originado de uma chamada de tool suspensa
            if (approval.suggestedPayload && approval.suggestedPayload.includes("toolName")) {
                try {
                    // Executar a tool aprovada
                    await this.mcpGateway.executeApprovedTool(approval.id);

                    // Voltar status do processo para rodando e progredir
                    if (approval.processExecutionId && approval.stepExecutionId) {
                        await this.processExecRepo.update(approval.processExecutionId, { status: "running" });
                        await this.moveToNextStep(approval.processExecutionId, approval.stepExecution.stepId);
                    }
                } catch (toolError: any) {
                    this.logger.error(`Erro ao executar ferramenta física aprovada: ${toolError.message}`);

                    // 1. Atualizar o item de aprovação original no banco de dados para "rejected"
                    approval.status = "rejected";
                    await this.approvalRepo.save(approval);

                    // 2. Atualizar os status da etapa e do processo para "failed"
                    if (approval.processExecutionId) {
                        await this.processExecRepo.update(approval.processExecutionId, {
                            status: "failed",
                            updatedAt: new Date()
                        });
                    }
                    if (approval.stepExecutionId) {
                        await this.stepExecRepo.update(approval.stepExecutionId, {
                            status: "failed",
                            responseOutput: `Erro ao executar: ${toolError.message}`
                        });
                    }

                    // 3. Salvar uma mensagem do tipo "ai" na tabela QueueChat informando o erro de forma clara
                    const errorMsg = `Falha ao executar a ação física no Google Drive: ${toolError.message}. Por favor, certifique-se de que a pasta de destino é um Shared Drive e a cota do Drive não foi excedida.`;
                    const aiMsg = this.chatRepo.create({
                        approvalQueueId: approvalId,
                        sender: "ai",
                        message: errorMsg
                    });
                    await this.chatRepo.save(aiMsg);

                    // 4. Retornar resposta de erro de forma amigável ao frontend sem quebrar o endpoint HTTP /respond com erro 500
                    throw new BadRequestException(errorMsg);
                }
            } else {
                // Aprovação textual/JSON padrão de decisão
                if (approval.processExecutionId && approval.stepExecutionId) {
                    await this.processExecRepo.update(approval.processExecutionId, { status: "running" });
                    await this.stepExecRepo.update(approval.stepExecutionId, { status: "completed" });
                    await this.moveToNextStep(approval.processExecutionId, approval.stepExecution.stepId);
                }
            }
        } else {
            // Rejeitado
            if (approval.processExecutionId && approval.stepExecutionId) {
                await this.updateExecutionStatusToFailed(approval.processExecutionId, "Ação rejeitada pelo operador.");
                await this.stepExecRepo.update(approval.stepExecutionId, {
                    status: "failed",
                    responseOutput: `Rejeitado pelo operador. Motivo: ${comment || "Não justificado."}`
                });
            }
        }

        return approval;
    }

    /**
     * Processa a conversa no chat de refinamento do agente
     */
    async handleChatRefinement(approvalId: string, message: string): Promise<QueueChat> {
        const approval = await this.approvalRepo.findOne({
            where: { id: approvalId },
            relations: ["processExecution", "stepExecution"]
        });

        if (!approval) throw new NotFoundException("Item da fila de aprovação não encontrado.");

        // 1. Gravar mensagem do usuário no histórico
        const userMsg = this.chatRepo.create({
            approvalQueueId: approvalId,
            sender: "user",
            message
        });
        await this.chatRepo.save(userMsg);

        // 2. Reexecutar a etapa de IA com a mensagem como contexto extra
        // Pega todo o histórico de conversas deste card para montar o contexto
        const chats = await this.chatRepo.find({
            where: { approvalQueueId: approvalId },
            order: { createdAt: "ASC" }
        });

        // Rodar novamente a etapa de forma assíncrona com o histórico do chat estruturado como diálogo
        if (approval.processExecutionId && approval.stepExecutionId) {
            // Reverter status para running temporariamente para reprocessar
            await this.processExecRepo.update(approval.processExecutionId, { status: "running" });
            await this.stepExecRepo.update(approval.stepExecutionId, { status: "running" });

            this.runStepExecution(approval.processExecutionId, approval.stepExecution.stepId, chats)
                .then(async () => {
                    // Após a reexecução, se a IA gerou uma resposta final, atualiza
                    const updatedApproval = await this.approvalRepo.findOneBy({ id: approvalId });
                    const lastStepExec = await this.stepExecRepo.findOneBy({ id: approval.stepExecutionId });

                    if (lastStepExec && lastStepExec.status === "completed") {
                        // IA aceitou as sugestões e seguiu
                        const aiMsg = this.chatRepo.create({
                            approvalQueueId: approvalId,
                            sender: "ai",
                            message: "Compreendido. Com base nas suas instruções, a ação foi executada e o processo seguiu em frente!"
                        });
                        await this.chatRepo.save(aiMsg);
                        await this.approvalRepo.update(approvalId, { status: "approved" });
                    } else {
                        // IA gerou nova proposta de aprovação
                        const aiMsg = this.chatRepo.create({
                            approvalQueueId: approvalId,
                            sender: "ai",
                            message: updatedApproval?.proposedAction || "Pendente de sua aprovação."
                        });
                        await this.chatRepo.save(aiMsg);
                    }
                })
                .catch(async (err) => {
                    const aiMsg = this.chatRepo.create({
                        approvalQueueId: approvalId,
                        sender: "ai",
                        message: `Erro ao reprocessar: ${err.message}`
                    });
                    await this.chatRepo.save(aiMsg);
                });
        }

        return userMsg;
    }

    /**
     * Retorna todas as execuções de processos, realizando uma auto-correção
     * nas execuções que ficaram presas em 'paused_for_approval' sem aprovações pendentes.
     */
    async getExecutionsWithCleanup(): Promise<ProcessExecution[]> {
        const executions = await this.processExecRepo.find({
            relations: ["process", "currentStep"],
            order: { createdAt: "DESC" }
        });

        const pausedExecs = executions.filter(e => e.status === "paused_for_approval");

        for (const exec of pausedExecs) {
            const pendingApproval = await this.approvalRepo.findOne({
                where: { processExecutionId: exec.id, status: "pending" }
            });

            if (!pendingApproval) {
                this.logger.warn(`Execução ${exec.id} presa em 'paused_for_approval' sem aprovação pendente. Auto-corrigindo para 'failed'.`);
                exec.status = "failed";
                exec.updatedAt = new Date();
                await this.processExecRepo.save(exec);

                await this.stepExecRepo.update(
                    { processExecutionId: exec.id, status: "waiting_approval" },
                    { status: "failed", responseOutput: "Execução suspensa devido a inconsistência de integridade no fluxo (órfã)." }
                );
            }
        }

        return executions;
    }

    private async updateExecutionStatusToFailed(executionId: string, errorMsg: string) {
        await this.processExecRepo.update(executionId, {
            status: "failed",
            updatedAt: new Date()
        });
    }
}
