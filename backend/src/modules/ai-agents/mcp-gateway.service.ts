import { Injectable, Logger, BadRequestException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { EventLog } from "./entities/event-log.entity";
import { ApprovalQueue } from "./entities/approval-queue.entity";
import { QueueChat } from "./entities/queue-chat.entity";
import { GoogleDriveService } from "./google-drive.service";
import { AiAgentsConfigService } from "./ai-agents-config.service";
import { ProcessExecution } from "./entities/process-execution.entity";
import { StepExecution } from "./entities/step-execution.entity";
import { EmailService } from "../email/email.service";

@Injectable()
export class McpGatewayService {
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
        private readonly driveService: GoogleDriveService,
        private readonly configService: AiAgentsConfigService,
        private readonly emailService: EmailService
    ) {}

    /**
     * Declara as ferramentas (Tools) do MCP Gateway para a OpenAI
     */
    listTools() {
        return [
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
    }

    /**
     * Intercepta, audita e executa/suspende a chamada de ferramentas
     */
    async callTool(
        toolName: string,
        args: any,
        processExecutionId?: string,
        stepExecutionId?: string
    ): Promise<any> {
        this.logger.log(`MCP Gateway interceptou a chamada da tool: ${toolName}`);

        // 1. Gerar ID de Evento Único (formato EV-XXXX)
        const eventNum = Math.floor(1000 + Math.random() * 9000);
        const eventId = `EV-${eventNum}`;

        const folderId = await this.configService.getGoogleDriveFolderId();
        const credentials = await this.configService.getGoogleDriveCredentials();

        // 2. Determinar se a ação requer aprovação humana
        // Por padrão de segurança/auditoria corporativa, escritas (gravações de arquivo) e envios de email requerem aprovação
        const requiresApproval = toolName === "drive_write_file" || toolName === "system_send_email";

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
                await this.approvalRepo.save(approvalItem);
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
                    message: savedApproval.proposedAction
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
     * Executa fisicamente uma chamada de ferramenta aprovada pelo operador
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

        const payload = JSON.parse(approval.suggestedPayload || "{}");
        const { toolName, args } = payload;

        const folderId = await this.configService.getGoogleDriveFolderId();
        const credentials = await this.configService.getGoogleDriveCredentials();

        try {
            let output = "";
            if (toolName === "drive_write_file") {
                if (!credentials) {
                    throw new BadRequestException("Credenciais do Google Drive não configuradas.");
                }
                output = await this.driveService.writeFile(args.fileName, args.content, folderId, credentials);
            } else if (toolName === "system_send_email") {
                // Enviar e-mail usando o EmailService do Eixo
                const emailLog = await this.emailService.sendEmail(
                    args.to,
                    args.subject,
                    undefined,
                    { body: args.body },
                    "AI_AGENTS"
                );
                output = `E-mail enviado com sucesso. ID do Log: ${emailLog.id}`;
            } else {
                throw new BadRequestException(`Ferramenta não suportada para execução pós-aprovação: ${toolName}`);
            }

            // Atualiza o log de eventos original
            const log = await this.eventLogRepo.findOneBy({ eventId: approval.eventId });
            if (log) {
                await this.eventLogRepo.update(log.id, {
                    status: "Executado",
                    humanAction: "Aprovado",
                    eventDescription: toolName === "system_send_email"
                        ? `E-mail enviado para ${args.to} com sucesso após aprovação humana.`
                        : `Ferramenta '${toolName}' executada com sucesso após aprovação humana. ID do arquivo criado: ${output}`
                });
            }

            // Libera e avança a execução
            if (approval.stepExecutionId) {
                await this.stepExecRepo.update(approval.stepExecutionId, {
                    status: "completed",
                    responseOutput: toolName === "system_send_email"
                        ? `E-mail enviado para ${args.to} com sucesso.`
                        : `Arquivo gravado com sucesso no Google Drive. ID: ${output}`
                });
            }

            return {
                status: "success",
                output
            };
        } catch (error) {
            this.logger.error("Erro ao executar tool aprovada:", error);
            const log = await this.eventLogRepo.findOneBy({ eventId: approval.eventId });
            if (log) {
                await this.eventLogRepo.update(log.id, {
                    status: "Erro",
                    eventDescription: `Falha ao executar '${toolName}' mesmo após aprovação: ${error.message}`
                });
            }
            if (approval.stepExecutionId) {
                await this.stepExecRepo.update(approval.stepExecutionId, {
                    status: "failed",
                    responseOutput: `Erro ao executar: ${error.message}`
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
