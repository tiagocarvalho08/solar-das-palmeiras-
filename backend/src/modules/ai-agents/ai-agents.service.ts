import { Injectable, Logger, BadRequestException, NotFoundException, OnModuleInit } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import * as fs from "fs";
import * as path from "path";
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
export class AiAgentsService implements OnModuleInit {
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

    async onModuleInit() {
        this.logger.log("Inicializando AiAgentsService - Verificando e corrigindo execuções órfãs...");
        try {
            await this.cleanupOrphanedExecutionsOnStartup();
        } catch (err) {
            this.logger.error(`Falha ao rodar o cleanup de startup: ${err.message}`);
        }
    }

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
            // Buscar histórico de etapas anteriores concluídas deste processo
            const previousExecutions = await this.stepExecRepo.find({
                where: { processExecutionId: processExecId, status: "completed" },
                relations: ["step"],
                order: { createdAt: "ASC" }
            });

            let contextHistory = "";
            if (previousExecutions.length > 0) {
                contextHistory = "\n\n## HISTÓRICO DE ETAPAS ANTERIORES CONCLUÍDAS DESTE PROCESSO:\n";
                previousExecutions.forEach((prev, idx) => {
                    contextHistory += `${idx + 1}. **Etapa: ${prev.step?.name || "Sem Nome"}**\n`;
                    contextHistory += `   - Instrução Original: "${prev.promptInput}"\n`;
                    contextHistory += `   - Resultado/Output Final: ${prev.responseOutput}\n`;
                });
                contextHistory += "\nUtilize as informações e outputs das etapas anteriores descritas acima para contextualizar a sua execução atual. Não execute novamente ações que já foram concluídas.\n";
            }

            // Instruções System para forçar comportamento do agente de responder JSON conforme o contrato
            let systemPrompt = "";
            if (step.prompt === "MANUAL") {
                const promptPath = path.join(__dirname, "prompts", "manual-prompt.md");
                const template = fs.readFileSync(promptPath, "utf8");
                systemPrompt = template
                    .replace("{stepName}", step.name)
                    .replace("{stepDescription}", step.description || "Nenhuma descrição fornecida");
            } else {
                const promptPath = path.join(__dirname, "prompts", "prompt.md");
                const template = fs.readFileSync(promptPath, "utf8");
                systemPrompt = template.replace("{stepName}", step.name);
            }

            if (contextHistory) {
                systemPrompt += contextHistory;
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
            const activeMcpTools = await this.mcpGateway.listTools();
            const tools = activeMcpTools.map((t) => ({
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
                    // Separar tools de leitura (execução direta) e tools de escrita/email (requer aprovação)
                    const directTools: { tc: any; toolName: string; args: any }[] = [];
                    const approvalTools: { tc: any; toolName: string; args: any }[] = [];
                    const toolResults: any[] = [];
                    let hasPaused = false;

                    for (const tc of currentMessage.tool_calls) {
                        const toolCallFunc = (tc as any).function;
                        const toolName = toolCallFunc.name;
                        const args = JSON.parse(toolCallFunc.arguments || "{}");
                        const requiresApproval = this.mcpGateway.requiresApproval(toolName);

                        if (requiresApproval) {
                            approvalTools.push({ tc, toolName, args });
                        } else {
                            directTools.push({ tc, toolName, args });
                        }
                    }

                    // 1. Executar todas as ferramentas de leitura diretamente
                    for (const dt of directTools) {
                        const toolResult = await this.mcpGateway.callTool(
                            dt.toolName, dt.args, processExecId, stepExec.id
                        );
                        if (toolResult.status === "success") {
                            toolResults.push({ id: dt.tc.id, output: toolResult.output });
                        } else {
                            throw new Error(`Falha na chamada de ferramenta do MCP: ${toolResult.message}`);
                        }
                    }

                    // 2. Se houver ferramentas que requerem aprovação, enviar TODAS em lote
                    if (approvalTools.length > 0) {
                        const batchItems = approvalTools.map(at => ({ toolName: at.toolName, args: at.args }));
                        await this.mcpGateway.callToolBatch(
                            batchItems,
                            processExecId,
                            stepExec.id,
                            currentMessage.content || undefined
                        );
                        this.logger.log(`${approvalTools.length} ferramenta(s) física(s) enviadas em lote para aprovação humana.`);
                        hasPaused = true;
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
                approvalItem.actionType = parsed.action_type || "conversar";
                approvalItem.suggestedPayload = JSON.stringify(parsed.suggested_payload || {});
                await this.approvalRepo.save(approvalItem);

                // Gravar nova mensagem da IA no chat de refinamento
                const chatMsg = this.chatRepo.create({
                    approvalQueueId: approvalItem.id,
                    sender: "ai",
                    message: parsed.proposed_action || content
                });
                await this.chatRepo.save(chatMsg);
            } else {
                const eventNum = Math.floor(1000 + Math.random() * 9000);
                eventId = `EV-${eventNum}`;

                approvalItem = this.approvalRepo.create({
                    eventId,
                    processExecutionId: processExecId,
                    stepExecutionId: stepExecId,
                    proposedAction: parsed.proposed_action || "Operador precisa validar a ação sugerida pela IA.",
                    confidence: parsed.confidence || 80,
                    agentName: "AI Agent",
                    status: "pending",
                    actionType: parsed.action_type || "conversar",
                    suggestedPayload: JSON.stringify(parsed.suggested_payload || {})
                });
                const savedApproval = await this.approvalRepo.save(approvalItem);

                // Criar mensagem inicial no chat de refinamento vinda do Agente de IA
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
                        client: "Operação de IA",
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
                    // Voltar status do processo para rodando preventivamente para evitar a limpeza (cleanup) de concorrência
                    if (approval.processExecutionId) {
                        await this.processExecRepo.update(approval.processExecutionId, { 
                            status: "running",
                            updatedAt: new Date()
                        });
                    }

                    // Executar a tool aprovada
                    await this.mcpGateway.executeApprovedTool(approval.id);

                    // Progredir
                    if (approval.processExecutionId && approval.stepExecutionId) {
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

        // Verificar se a mensagem é uma aprovação textual e se o item de aprovação está em estado 'confirmar_rejeitar'
        const hasSuggestedPayload = approval.suggestedPayload && approval.suggestedPayload.includes("toolName");
        const isWaitingConfirmReject = approval.actionType === "confirmar_rejeitar";

        const clean = message
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()?]/g, "")
            .trim();

        const isNegation = clean.includes("nao") || clean.includes("nunca") || clean.includes("cancelar") || clean.includes("rejeitar") || clean.includes("recusar") || clean.includes("nem");
        
        let isApproval = false;
        if (!isNegation) {
            const approvalPhrases = [
                "pode enviar",
                "pode mandar",
                "pode executar",
                "pode ir",
                "ok",
                "enviar",
                "mandar",
                "aprovar",
                "aprovado",
                "confirmar",
                "confirmado",
                "autorizado",
                "executar",
                "vai",
                "sim",
                "pode",
                "fechado",
                "de acordo"
            ];
            if (approvalPhrases.includes(clean)) {
                isApproval = true;
            } else if ((clean.startsWith("pode ") || clean.startsWith("ok ")) && 
                (clean.includes("enviar") || clean.includes("mandar") || clean.includes("executar") || clean.includes("aprovar") || clean.includes("ir"))) {
                isApproval = true;
            }
        }

        if (isWaitingConfirmReject && isApproval) {
            const aiMsg = this.chatRepo.create({
                approvalQueueId: approvalId,
                sender: "ai",
                message: hasSuggestedPayload 
                    ? "Entendido! Processando e executando as ferramentas aprovadas..." 
                    : "Entendido! Confirmando a ação e prosseguindo..."
            });
            await this.chatRepo.save(aiMsg);

            // Executar em background para retornar rápido
            setTimeout(async () => {
                try {
                    await this.handleApprovalResponse(approvalId, "approved");
                    aiMsg.message = hasSuggestedPayload
                        ? "Ferramentas executadas com sucesso! O processo avançou para a próxima etapa."
                        : "Ação confirmada com sucesso! O processo avançou para a próxima etapa.";
                    await this.chatRepo.save(aiMsg);
                } catch (err: any) {
                    this.logger.error(`Erro ao aprovar via chat: ${err.message}`);
                    aiMsg.message = `Erro ao executar a ação física: ${err.message}`;
                    await this.chatRepo.save(aiMsg);
                }
            }, 50);

            return userMsg;
        }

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
                         // A nova mensagem explicativa já foi gerada no chat de refinamento
                         // durante a execução de runStepExecution (por callTool ou processAiResponse).
                         // Portanto, não inserimos mensagem extra redundante aqui.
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
     * nas execuções que ficaram presas em 'paused_for_approval' sem aprovações pendentes,
     * ou travadas em 'running' há mais de 10 minutos (ex: devido a reinício do servidor).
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
                // Margem de tolerância temporal de 30 segundos contra condições de corrida:
                // se a execução foi atualizada recentemente, ela pode estar no meio de um processamento de transição de status.
                const toleranceTime = new Date(Date.now() - 30 * 1000);
                if (exec.updatedAt > toleranceTime) {
                    this.logger.log(`Execução ${exec.id} em 'paused_for_approval' sem pendência, mas atualizada recentemente. Ignorando cleanup temporariamente.`);
                    continue;
                }

                this.logger.warn(`Execução ${exec.id} presa em 'paused_for_approval' sem aprovação pendente. Auto-corrigindo para 'failed'.`);
                exec.status = "failed";
                exec.updatedAt = new Date();
                await this.processExecRepo.save(exec);

                const stepExecs = await this.stepExecRepo.find({
                    where: { processExecutionId: exec.id, status: "waiting_approval" }
                });
                for (const stepExec of stepExecs) {
                    stepExec.status = "failed";
                    stepExec.responseOutput = "Execução suspensa devido a inconsistência de integridade no fluxo (órfã).";
                    await this.stepExecRepo.save(stepExec);
                }
            }
        }

        const runningExecs = executions.filter(e => e.status === "running");
        const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);

        for (const exec of runningExecs) {
            if (exec.updatedAt < tenMinutesAgo) {
                this.logger.warn(`Execução ${exec.id} presa em 'running' há mais de 10 minutos. Auto-corrigindo para 'failed'.`);
                exec.status = "failed";
                exec.updatedAt = new Date();
                await this.processExecRepo.save(exec);

                const stepExecs = await this.stepExecRepo.find({
                    where: { processExecutionId: exec.id, status: "running" }
                });
                for (const stepExec of stepExecs) {
                    stepExec.status = "failed";
                    stepExec.responseOutput = "Execução interrompida por inatividade/tempo limite excedido (estolada).";
                    await this.stepExecRepo.save(stepExec);
                }
            }
        }

        return executions;
    }

    /**
     * Executa a higienização de execuções órfãs que ficaram presas na inicialização do servidor.
     */
    async cleanupOrphanedExecutionsOnStartup(): Promise<void> {
        this.logger.log("Higienizando execuções órfãs no startup...");
        
        // 1. Limpar execuções em 'running'
        const runningExecutions = await this.processExecRepo.find({
            where: { status: "running" }
        });

        for (const exec of runningExecutions) {
            this.logger.warn(`Execução ${exec.id} órfã em 'running' detectada no startup. Corrigindo para 'failed'.`);
            exec.status = "failed";
            exec.updatedAt = new Date();
            await this.processExecRepo.save(exec);

            // Gravar log no EventLog
            const logId = `EV-${Math.floor(1000 + Math.random() * 9000)}`;
            await this.eventLogRepo.save(
                this.eventLogRepo.create({
                    eventId: logId,
                    agent: "ERP",
                    eventDescription: `Execução interrompida devido ao reinício inesperado do servidor.`,
                    client: "Sistema Principal",
                    origin: "Auto-correção",
                    status: "Erro",
                    processExecutionId: exec.id
                })
            );

            // Atualizar etapas que estavam rodando
            const runningSteps = await this.stepExecRepo.find({
                where: { processExecutionId: exec.id, status: "running" }
            });

            for (const stepExec of runningSteps) {
                stepExec.status = "failed";
                stepExec.responseOutput = "Execução interrompida devido ao reinício inesperado do servidor.";
                await this.stepExecRepo.save(stepExec);
            }
        }

        // 2. Limpar execuções em 'paused_for_approval' sem cards pendentes
        const pausedExecutions = await this.processExecRepo.find({
            where: { status: "paused_for_approval" }
        });

        for (const exec of pausedExecutions) {
            const pendingApproval = await this.approvalRepo.findOne({
                where: { processExecutionId: exec.id, status: "pending" }
            });

            if (!pendingApproval) {
                this.logger.warn(`Execução ${exec.id} órfã em 'paused_for_approval' detectada no startup (sem pendência). Corrigindo para 'failed'.`);
                exec.status = "failed";
                exec.updatedAt = new Date();
                await this.processExecRepo.save(exec);

                const logId = `EV-${Math.floor(1000 + Math.random() * 9000)}`;
                await this.eventLogRepo.save(
                    this.eventLogRepo.create({
                        eventId: logId,
                        agent: "ERP",
                        eventDescription: `Execução suspensa por inconsistência de estado no startup (sem pendência).`,
                        client: "Sistema Principal",
                        origin: "Auto-correção",
                        status: "Erro",
                        processExecutionId: exec.id
                    })
                );

                const waitingSteps = await this.stepExecRepo.find({
                    where: { processExecutionId: exec.id, status: "waiting_approval" }
                });

                for (const stepExec of waitingSteps) {
                    stepExec.status = "failed";
                    stepExec.responseOutput = "Execução suspensa devido a inconsistência de integridade no fluxo (órfã).";
                    await this.stepExecRepo.save(stepExec);
                }
            }
        }
    }

    /**
     * Retoma uma execução que falhou a partir de sua etapa atual.
     */
    async resumeProcessExecution(executionId: string): Promise<ProcessExecution> {
        const execution = await this.processExecRepo.findOne({
            where: { id: executionId },
            relations: ["process"]
        });

        if (!execution) {
            throw new NotFoundException("Execução não encontrada.");
        }
        if (execution.status !== "failed") {
            throw new BadRequestException("Apenas execuções falhadas podem ser retomadas.");
        }

        const stepId = execution.currentStepId;
        if (!stepId) {
            throw new BadRequestException("Não há etapa atual definida para esta execução.");
        }

        // Resetar StepExecution se houver
        const stepExec = await this.stepExecRepo.findOne({
            where: { processExecutionId: execution.id, stepId }
        });

        if (stepExec) {
            stepExec.status = "running";
            await this.stepExecRepo.save(stepExec);
        }

        // Reverter status da execução do processo para running
        execution.status = "running";
        execution.updatedAt = new Date();
        const savedExec = await this.processExecRepo.save(execution);

        // Registrar log de evento
        const logId = `EV-${Math.floor(1000 + Math.random() * 9000)}`;
        await this.eventLogRepo.save(
            this.eventLogRepo.create({
                eventId: logId,
                agent: "ERP",
                eventDescription: `Retomando execução do processo '${execution.process?.name || ""}' a partir da etapa atual.`,
                client: "Sistema Principal",
                origin: "Retomada Manual",
                status: "Executado",
                processExecutionId: savedExec.id
            })
        );

        // Executar a etapa de forma assíncrona
        this.runStepExecution(savedExec.id, stepId).catch((err) => {
            this.logger.error(`Falha ao retomar etapa ${stepId}: ${err.message}`);
        });

        return savedExec;
    }

    /**
     * Cancela uma execução ativa (running ou paused_for_approval).
     */
    async cancelProcessExecution(executionId: string): Promise<ProcessExecution> {
        const execution = await this.processExecRepo.findOne({
            where: { id: executionId },
            relations: ["process"]
        });

        if (!execution) {
            throw new NotFoundException("Execução não encontrada.");
        }
        if (execution.status !== "running" && execution.status !== "paused_for_approval" && execution.status !== "failed") {
            throw new BadRequestException("Apenas execuções ativas, pausadas ou falhadas podem ser canceladas.");
        }

        // Cancelar etapa atual
        if (execution.currentStepId) {
            const runningSteps = await this.stepExecRepo.find({
                where: { 
                    processExecutionId: execution.id, 
                    stepId: execution.currentStepId 
                }
            });

            for (const stepExec of runningSteps) {
                if (stepExec.status === "running" || stepExec.status === "waiting_approval") {
                    stepExec.status = "failed";
                    stepExec.responseOutput = "Cancelado manualmente pelo operador.";
                    await this.stepExecRepo.save(stepExec);
                }
            }
        }

        // Rejeitar cards de aprovação pendentes
        const pendingApprovals = await this.approvalRepo.find({
            where: { processExecutionId: execution.id, status: "pending" }
        });
        for (const approval of pendingApprovals) {
            approval.status = "rejected";
            await this.approvalRepo.save(approval);
        }

        // Marcar processo como cancelado
        execution.status = "cancelled";
        execution.updatedAt = new Date();
        const savedExec = await this.processExecRepo.save(execution);

        // Registrar log
        const logId = `EV-${Math.floor(1000 + Math.random() * 9000)}`;
        await this.eventLogRepo.save(
            this.eventLogRepo.create({
                eventId: logId,
                agent: "ERP",
                eventDescription: `Execução cancelada manualmente pelo operador.`,
                client: "Sistema Principal",
                origin: "Cancelamento Manual",
                status: "Erro",
                processExecutionId: savedExec.id
            })
        );

        return savedExec;
    }

    private async updateExecutionStatusToFailed(executionId: string, errorMsg: string) {
        const exec = await this.processExecRepo.findOneBy({ id: executionId });
        if (exec) {
            exec.status = "failed";
            exec.updatedAt = new Date();
            await this.processExecRepo.save(exec);
        }
    }
}
