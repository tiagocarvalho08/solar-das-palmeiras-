import { Injectable, Logger, BadRequestException, OnModuleInit } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { EventLog } from "./entities/event-log.entity";
import { ApprovalQueue } from "./entities/approval-queue.entity";
import { QueueChat } from "./entities/queue-chat.entity";
import { McpCapability } from "./entities/mcp-capability.entity";
import { GoogleDriveService } from "./google-drive.service";
import { AiAgentsConfigService } from "./ai-agents-config.service";
import { ProcessExecution } from "./entities/process-execution.entity";
import { StepExecution } from "./entities/step-execution.entity";
import { EmailService } from "../email/email.service";

@Injectable()
export class McpGatewayService implements OnModuleInit {
    private readonly logger = new Logger(McpGatewayService.name);

    constructor(
        @InjectRepository(EventLog)
        private readonly eventLogRepo: Repository<EventLog>,
        @InjectRepository(ApprovalQueue)
        private readonly approvalRepo: Repository<ApprovalQueue>,
        @InjectRepository(ProcessExecution)
        private readonly processExecRepo: Repository<ProcessExecution>,
        @InjectRepository(StepExecution)
        private readonly stepExecRepo: Repository<StepExecution>,
        @InjectRepository(QueueChat)
        private readonly chatRepo: Repository<QueueChat>,
        @InjectRepository(McpCapability)
        private readonly capabilityRepo: Repository<McpCapability>,
        private readonly driveService: GoogleDriveService,
        private readonly configService: AiAgentsConfigService,
        private readonly emailService: EmailService
    ) {}

    async onModuleInit() {
        this.logger.log("McpGatewayService inicializado. Verificando capacidades do MCP...");
        try {
            await this.seedCapabilities();
        } catch (error) {
            this.logger.error(`Erro ao rodar seed de capacidades do MCP: ${error.message}`);
        }
    }

    private async seedCapabilities() {
        const defaultCapabilities = [
            { name: 'drive_list_files', description: 'Lista os arquivos de texto e documentos disponíveis em uma pasta do Google Drive.' },
            { name: 'drive_read_file', description: 'Lê o conteúdo em texto plano de um arquivo do Google Drive a partir de seu ID exclusivo.' },
            { name: 'drive_read_pdf', description: 'Baixa um arquivo PDF do Google Drive e extrai todo o seu conteúdo em texto plano.' },
            { name: 'drive_write_file', description: 'Cria e escreve conteúdo textual em um novo arquivo dentro de uma pasta do Google Drive (Requer aprovação).' },
            { name: 'drive_move_file', description: 'Move um arquivo do Google Drive para outra pasta de destino dentro do diretório compartilhado (Requer aprovação).' },
            { name: 'system_send_email', description: 'Envia um e-mail de notificação para um destinatário específico (Requer aprovação).' }
        ];

        for (const cap of defaultCapabilities) {
            const exists = await this.capabilityRepo.findOneBy({ name: cap.name });
            if (!exists) {
                this.logger.log(`Registrando capacidade default no banco de dados: ${cap.name}`);
                await this.capabilityRepo.save(this.capabilityRepo.create({
                    name: cap.name,
                    description: cap.description,
                    active: true
                }));
            }
        }
    }

    /**
     * Declara as ferramentas (Tools) do MCP Gateway para a OpenAI
     */
    async listTools() {
        const dbTools = await this.capabilityRepo.find();
        const activeNames = new Set(dbTools.filter(t => t.active).map(t => t.name));

        const allTools = [
            {
                name: "drive_list_files",
                description: "Lista os arquivos de texto e documentos disponíveis em uma pasta do Google Drive.",
                parameters: {
                    type: "object",
                    properties: {},
                    required: []
                }
            },
            {
                name: "drive_read_file",
                description: "Lê o conteúdo em texto plano de um arquivo do Google Drive a partir de seu ID exclusivo.",
                parameters: {
                    type: "object",
                    properties: {
                        fileId: {
                            type: "string",
                            description: "O identificador exclusivo (ID) do arquivo no Google Drive."
                        }
                    },
                    required: ["fileId"]
                }
            },
            {
                name: "drive_read_pdf",
                description: "Baixa um arquivo PDF do Google Drive a partir de seu ID exclusivo e extrai todo o seu conteúdo em texto plano. Use esta ferramenta APENAS para arquivos PDF.",
                parameters: {
                    type: "object",
                    properties: {
                        fileId: {
                            type: "string",
                            description: "O identificador exclusivo (ID) do arquivo PDF no Google Drive."
                        }
                    },
                    required: ["fileId"]
                }
            },
            {
                name: "drive_write_file",
                description: "Cria e escreve conteúdo textual em um novo arquivo dentro de uma pasta do Google Drive.",
                parameters: {
                    type: "object",
                    properties: {
                        fileName: {
                            type: "string",
                            description: "Nome do arquivo a ser criado (ex: 'relatorio.txt')."
                        },
                        content: {
                            type: "string",
                            description: "Conteúdo em texto plano a ser gravado no arquivo."
                        }
                    },
                    required: ["fileName", "content"]
                }
            },
            {
                name: "drive_move_file",
                description: "Move um arquivo do Google Drive para outra pasta de destino dentro do diretório compartilhado.",
                parameters: {
                    type: "object",
                    properties: {
                        fileId: {
                            type: "string",
                            description: "O ID exclusivo do arquivo que deve ser movido."
                        },
                        targetFolderName: {
                            type: "string",
                            description: "O nome da pasta de destino dentro do diretório compartilhado (será criada se não existir)."
                        },
                        targetFolderId: {
                            type: "string",
                            description: "O ID direto da pasta de destino (opcional, se já conhecido)."
                        }
                    },
                    required: ["fileId"]
                }
            },
            {
                name: "system_send_email",
                description: "Envia um e-mail de notificação para um destinatário específico.",
                parameters: {
                    type: "object",
                    properties: {
                        to: {
                            type: "string",
                            description: "O endereço de e-mail do destinatário."
                        },
                        subject: {
                            type: "string",
                            description: "O assunto do e-mail."
                        },
                        body: {
                            type: "string",
                            description: "O corpo/conteúdo da mensagem (suporta texto simples ou HTML)."
                        }
                    },
                    required: ["to", "subject", "body"]
                }
            }
        ];

        return allTools.filter(t => activeNames.has(t.name));
    }

    /**
     * Determina se uma ferramenta requer aprovação humana
     */
    requiresApproval(toolName: string): boolean {
        return toolName === "drive_write_file" || 
               toolName === "system_send_email" || 
               toolName === "drive_move_file";
    }

    /**
     * Intercepta, audita e executa/suspende a chamada de ferramentas
     */
    async callTool(
        toolName: string,
        args: any,
        processExecutionId?: string,
        stepExecutionId?: string,
        aiExplanation?: string
    ): Promise<any> {
        this.logger.log(`MCP Gateway interceptou a chamada da tool: ${toolName}`);

        // Validar se a capacidade está ativa no banco de dados
        const dbTool = await this.capabilityRepo.findOneBy({ name: toolName });
        if (dbTool && !dbTool.active) {
            this.logger.warn(`Chamada bloqueada: a capacidade '${toolName}' está desativada no MCP.`);
            throw new BadRequestException(`A capacidade '${toolName}' está temporariamente desativada pelo administrador.`);
        }

        // 1. Gerar ID de Evento Único (formato EV-XXXX)
        const eventNum = Math.floor(1000 + Math.random() * 9000);
        const eventId = `EV-${eventNum}`;

        const folderId = await this.configService.getGoogleDriveFolderId();
        const credentials = await this.configService.getGoogleDriveCredentials();

        // 2. Determinar se a ação requer aprovação humana
        const requiresApproval = this.requiresApproval(toolName);

        // Registrar o log de eventos inicial
        const eventLog = this.eventLogRepo.create({
            eventId,
            agent: this.getAgentNameByTool(toolName),
            eventDescription: `IA solicitou execução da ferramenta '${toolName}' com parâmetros: ${JSON.stringify(args)}`,
            client: "Cliente em Processamento",
            origin: "MCP Gateway",
            status: requiresApproval ? "Aguardando" : "Executado",
            processExecutionId,
            stepExecutionId
        });
        await this.eventLogRepo.save(eventLog);

        if (requiresApproval) {
            // Suspender a execução e gravar na fila de aprovação humana
            let proposedAction = "";
            if (toolName === "drive_write_file") {
                proposedAction = `Criar arquivo '${args.fileName}' no Google Drive contendo dados resumidos.`;
            } else if (toolName === "system_send_email") {
                proposedAction = `Enviar e-mail para ${args.to} com o assunto: "${args.subject}".`;
            } else if (toolName === "drive_move_file") {
                const targetLabel = args.targetFolderName ? `pasta '${args.targetFolderName}'` : `pasta ID ${args.targetFolderId}`;
                proposedAction = `Mover o arquivo de ID ${args.fileId} para a ${targetLabel} no Google Drive.`;
            } else {
                proposedAction = `Executar ferramenta '${toolName}' com parâmetros: ${JSON.stringify(args)}`;
            }
            
            // Verificar se já existe um item pendente para este stepExecutionId
            let approvalItem: ApprovalQueue | null = null;
            if (stepExecutionId) {
                approvalItem = await this.approvalRepo.findOne({
                    where: { stepExecutionId, status: "pending" }
                });
            }

            if (approvalItem) {
                // Atualizar o item existente
                approvalItem.proposedAction = proposedAction;
                approvalItem.suggestedPayload = JSON.stringify({ toolName, args });
                approvalItem.actionType = "confirmar_rejeitar"; // Muda para aprovação física de ferramenta
                await this.approvalRepo.save(approvalItem);

                // Sempre registrar a proposta/explicação da IA no chat para manter o operador informado
                const chatMsg = this.chatRepo.create({
                    approvalQueueId: approvalItem.id,
                    sender: "ai",
                    message: aiExplanation || `Propus a seguinte ação física para a sua validação: **${proposedAction}**`
                });
                await this.chatRepo.save(chatMsg);
            } else {
                // Criar novo item
                approvalItem = this.approvalRepo.create({
                    eventId,
                    processExecutionId,
                    stepExecutionId,
                    proposedAction,
                    confidence: 90, // Confiança padrão
                    agentName: this.getAgentNameByTool(toolName),
                    status: "pending",
                    actionType: "confirmar_rejeitar",
                    suggestedPayload: JSON.stringify({ toolName, args }) // Guardado como texto
                });
                const savedApproval = await this.approvalRepo.save(approvalItem);

                // Criar mensagem inicial no chat de refinamento vinda do Agente
                const initialChatMsg = this.chatRepo.create({
                    approvalQueueId: savedApproval.id,
                    sender: "ai",
                    message: aiExplanation || `Propus a seguinte ação física para a sua validação: **${savedApproval.proposedAction}**`
                });
                await this.chatRepo.save(initialChatMsg);
            }

            // Atualizar status da execução do processo para aguardando aprovação
            if (processExecutionId) {
                await this.processExecRepo.update(processExecutionId, {
                    status: "paused_for_approval"
                });
            }
            if (stepExecutionId) {
                await this.stepExecRepo.update(stepExecutionId, {
                    status: "waiting_approval"
                });
            }

            return {
                status: "waiting_approval",
                eventId,
                proposedAction,
                confidence: 90,
                actionType: "confirmar_rejeitar",
                message: "A execução desta ferramenta requer aprovação humana."
            };
        }

        // Execução direta (Leituras)
        try {
            if (!credentials) {
                throw new BadRequestException("Credenciais do Google Drive não configuradas no sistema.");
            }

            let output = "";
            if (toolName === "drive_list_files") {
                const files = await this.driveService.listFiles(folderId, credentials);
                output = JSON.stringify(files);
            } else if (toolName === "drive_read_file") {
                output = await this.driveService.readFile(args.fileId, credentials);
            } else if (toolName === "drive_read_pdf") {
                output = await this.driveService.readPdf(args.fileId, credentials);
            } else {
                throw new BadRequestException(`Ferramenta desconhecida: ${toolName}`);
            }

            return {
                status: "success",
                output
            };
        } catch (error) {
            // Atualiza o log para Erro
            await this.eventLogRepo.update(eventLog.id, {
                status: "Erro",
                eventDescription: `Falha ao executar '${toolName}': ${error.message}`
            });

            return {
                status: "error",
                message: error.message
            };
        }
    }

    /**
     * Envia um lote de ferramentas que requerem aprovação como um único item na fila.
     * Resolve o problema de múltiplas tool_calls da OpenAI sendo perdidas.
     */
    async callToolBatch(
        tools: { toolName: string; args: any }[],
        processExecutionId?: string,
        stepExecutionId?: string,
        aiExplanation?: string
    ): Promise<any> {
        this.logger.log(`MCP Gateway recebeu lote de ${tools.length} ferramenta(s) para aprovação.`);

        // Validar se as capacidades estão ativas
        for (const t of tools) {
            const dbTool = await this.capabilityRepo.findOneBy({ name: t.toolName });
            if (dbTool && !dbTool.active) {
                this.logger.warn(`Chamada em lote bloqueada: a capacidade '${t.toolName}' está desativada no MCP.`);
                throw new BadRequestException(`A capacidade '${t.toolName}' está temporariamente desativada pelo administrador.`);
            }
        }

        // Gerar ID de Evento Único
        const eventNum = Math.floor(1000 + Math.random() * 9000);
        const eventId = `EV-${eventNum}`;

        // Montar a descrição agregada de todas as ações
        const actionDescriptions = tools.map(t => {
            if (t.toolName === "drive_write_file") {
                return `Criar arquivo '${t.args.fileName}' no Google Drive`;
            } else if (t.toolName === "system_send_email") {
                return `Enviar e-mail para ${t.args.to} com o assunto: "${t.args.subject}"`;
            } else if (t.toolName === "drive_move_file") {
                const targetLabel = t.args.targetFolderName ? `pasta '${t.args.targetFolderName}'` : `pasta ID ${t.args.targetFolderId}`;
                return `Mover o arquivo de ID ${t.args.fileId} para a ${targetLabel} no Google Drive`;
            } else {
                return `Executar '${t.toolName}'`;
            }
        });
        const proposedAction = actionDescriptions.length === 1
            ? actionDescriptions[0]
            : `Executar ${actionDescriptions.length} ações:\n${actionDescriptions.map((d, i) => `${i + 1}. ${d}`).join('\n')}`;

        // Registrar log de eventos
        const eventLog = this.eventLogRepo.create({
            eventId,
            agent: this.getAgentNameByTool(tools[0].toolName),
            eventDescription: `IA solicitou ${tools.length} ação(ões) física(s): ${proposedAction}`,
            client: "Cliente em Processamento",
            origin: "MCP Gateway",
            status: "Aguardando",
            processExecutionId,
            stepExecutionId
        });
        await this.eventLogRepo.save(eventLog);

        // Salvar payload como ARRAY de {toolName, args}
        const batchPayload = JSON.stringify(tools);

        // Verificar se já existe um item pendente para este stepExecutionId
        let approvalItem: ApprovalQueue | null = null;
        if (stepExecutionId) {
            approvalItem = await this.approvalRepo.findOne({
                where: { stepExecutionId, status: "pending" }
            });
        }

        if (approvalItem) {
            approvalItem.proposedAction = proposedAction;
            approvalItem.suggestedPayload = batchPayload;
            approvalItem.actionType = "confirmar_rejeitar";
            await this.approvalRepo.save(approvalItem);

            const chatMsg = this.chatRepo.create({
                approvalQueueId: approvalItem.id,
                sender: "ai",
                message: aiExplanation || `Propus as seguintes ações para a sua validação:\n\n${proposedAction}`
            });
            await this.chatRepo.save(chatMsg);
        } else {
            approvalItem = this.approvalRepo.create({
                eventId,
                processExecutionId,
                stepExecutionId,
                proposedAction,
                confidence: 90,
                agentName: this.getAgentNameByTool(tools[0].toolName),
                status: "pending",
                actionType: "confirmar_rejeitar",
                suggestedPayload: batchPayload
            });
            const savedApproval = await this.approvalRepo.save(approvalItem);

            const initialChatMsg = this.chatRepo.create({
                approvalQueueId: savedApproval.id,
                sender: "ai",
                message: aiExplanation || `Propus as seguintes ações para a sua validação:\n\n${proposedAction}`
            });
            await this.chatRepo.save(initialChatMsg);
        }

        // Atualizar status da execução
        if (processExecutionId) {
            await this.processExecRepo.update(processExecutionId, { status: "paused_for_approval" });
        }
        if (stepExecutionId) {
            await this.stepExecRepo.update(stepExecutionId, { status: "waiting_approval" });
        }

        return {
            status: "waiting_approval",
            eventId,
            proposedAction,
            confidence: 90,
            actionType: "confirmar_rejeitar",
            message: `${tools.length} ação(ões) física(s) requer(em) aprovação humana.`
        };
    }

    /**
     * Executa fisicamente uma chamada de ferramenta aprovada pelo operador.
     * Suporta payload único {toolName, args} ou array [{toolName, args}, ...].
     */
    async executeApprovedTool(approvalId: string): Promise<any> {
        const approval = await this.approvalRepo.findOne({
            where: { id: approvalId },
            relations: ["processExecution", "stepExecution"]
        });

        if (!approval) throw new BadRequestException("Registro de aprovação não encontrado.");
        if (approval.status !== "approved") {
            throw new BadRequestException("Esta aprovação humana ainda não foi liberada pelo operador.");
        }

        const rawPayload = JSON.parse(approval.suggestedPayload || "{}");

        // Suportar tanto payload único {toolName, args} quanto array [{toolName, args}, ...]
        const toolList: { toolName: string; args: any }[] = Array.isArray(rawPayload)
            ? rawPayload
            : [rawPayload];

        const folderId = await this.configService.getGoogleDriveFolderId();
        const credentials = await this.configService.getGoogleDriveCredentials();

        const outputs: string[] = [];

        try {
            for (const { toolName, args } of toolList) {
                let output = "";
                if (toolName === "drive_write_file") {
                    if (!credentials) {
                        throw new BadRequestException("Credenciais do Google Drive não configuradas.");
                    }
                    output = await this.driveService.writeFile(args.fileName, args.content, folderId, credentials);
                } else if (toolName === "drive_move_file") {
                    if (!credentials) {
                        throw new BadRequestException("Credenciais do Google Drive não configuradas.");
                    }
                    output = await this.driveService.moveFile(args.fileId, args.targetFolderName, args.targetFolderId, folderId, credentials);
                } else if (toolName === "system_send_email") {
                    const emailLog = await this.emailService.sendEmail(
                        args.to,
                        args.subject,
                        undefined,
                        { body: args.body },
                        "AI_AGENTS"
                    );
                    output = `E-mail enviado para ${args.to} com sucesso. ID do Log: ${emailLog.id}`;
                } else {
                    throw new BadRequestException(`Ferramenta não suportada para execução pós-aprovação: ${toolName}`);
                }
                outputs.push(output);
                this.logger.log(`Tool '${toolName}' executada com sucesso. Output: ${output}`);
            }

            // Atualiza o log de eventos original
            const log = await this.eventLogRepo.findOneBy({ eventId: approval.eventId });
            if (log) {
                await this.eventLogRepo.update(log.id, {
                    status: "Executado",
                    humanAction: "Aprovado",
                    eventDescription: toolList.length === 1
                        ? (toolList[0].toolName === "system_send_email"
                            ? `E-mail enviado para ${toolList[0].args.to} com sucesso após aprovação humana.`
                            : `Ferramenta '${toolList[0].toolName}' executada com sucesso após aprovação humana.`)
                        : `${toolList.length} ação(ões) executadas com sucesso após aprovação humana: ${outputs.join(' | ')}`
                });
            }

            // Libera e avança a execução
            if (approval.stepExecutionId) {
                await this.stepExecRepo.update(approval.stepExecutionId, {
                    status: "completed",
                    responseOutput: toolList.length === 1
                        ? outputs[0]
                        : `${toolList.length} ação(ões) executadas com sucesso:\n${outputs.join('\n')}`
                });
            }

            return {
                status: "success",
                output: outputs.join(' | ')
            };
        } catch (error) {
            this.logger.error("Erro ao executar tool(s) aprovada(s):", error);
            const log = await this.eventLogRepo.findOneBy({ eventId: approval.eventId });
            if (log) {
                await this.eventLogRepo.update(log.id, {
                    status: "Erro",
                    eventDescription: `Falha ao executar ferramenta(s) mesmo após aprovação: ${error.message}`
                });
            }
            if (approval.stepExecutionId) {
                await this.stepExecRepo.update(approval.stepExecutionId, {
                    status: "failed",
                    responseOutput: `Erro ao executar: ${error.message}. ${outputs.length > 0 ? `Ações já executadas com sucesso: ${outputs.join(' | ')}` : ''}`
                });
            }
            throw error;
        }
    }

    private getAgentNameByTool(toolName: string): string {
        if (toolName.startsWith("drive_")) return "Drive";
        if (toolName === "system_send_email") return "Email";
        return "System Agent";
    }
}
