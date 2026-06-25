import { Controller, Get, Post, Put, Delete, Body, Param, Query, BadRequestException, HttpCode, HttpStatus } from "@nestjs/common";
import { AiAgentsService } from "./ai-agents.service";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { Process } from "./entities/process.entity";
import { Step } from "./entities/step.entity";
import { EventLog } from "./entities/event-log.entity";
import { ApprovalQueue } from "./entities/approval-queue.entity";
import { QueueChat } from "./entities/queue-chat.entity";
import { ProcessExecution } from "./entities/process-execution.entity";
import { McpCapability } from "./entities/mcp-capability.entity";
import { AuditService } from "../audit/audit.service";

@Controller("ai-agents")
export class AiAgentsController {
    constructor(
        private readonly aiAgentsService: AiAgentsService,
        @InjectRepository(Process)
        private readonly processRepo: Repository<Process>,
        @InjectRepository(Step)
        private readonly stepRepo: Repository<Step>,
        @InjectRepository(EventLog)
        private readonly eventLogRepo: Repository<EventLog>,
        @InjectRepository(ApprovalQueue)
        private readonly approvalRepo: Repository<ApprovalQueue>,
        @InjectRepository(QueueChat)
        private readonly chatRepo: Repository<QueueChat>,
        @InjectRepository(ProcessExecution)
        private readonly processExecRepo: Repository<ProcessExecution>,
        @InjectRepository(McpCapability)
        private readonly capabilityRepo: Repository<McpCapability>,
        private readonly auditService: AuditService
    ) {}

    // --- PROCESSOS ---

    @Post("processes")
    async createProcess(@Body() body: any) {
        const { name, description, startDate, endDate, status, steps } = body;
        if (!name || !startDate) {
            throw new BadRequestException("Nome e Data de Início são obrigatórios.");
        }

        const process = this.processRepo.create({
            name,
            description,
            startDate: new Date(startDate),
            endDate: endDate ? new Date(endDate) : null,
            status: status || "Ativo"
        });

        const savedProcess = await this.processRepo.save(process);

        if (steps && steps.length > 0) {
            const stepEntities = steps.map((s: any, index: number) => 
                this.stepRepo.create({
                    processId: savedProcess.id,
                    name: s.name,
                    description: s.description,
                    prompt: s.prompt,
                    order: s.order !== undefined ? s.order : index
                })
            );
            await this.stepRepo.save(stepEntities);
        }

        return this.processRepo.findOne({
            where: { id: savedProcess.id },
            relations: ["steps"]
        });
    }

    @Get("processes")
    async getProcesses() {
        return this.processRepo.find({
            relations: ["steps"],
            order: { name: "ASC" }
        });
    }

    @Get("processes/:id")
    async getProcessById(@Param("id") id: string) {
        const process = await this.processRepo.findOne({
            where: { id },
            relations: ["steps"]
        });
        if (!process) throw new BadRequestException("Processo não encontrado.");
        return process;
    }

    @Put("processes/:id")
    async updateProcess(@Param("id") id: string, @Body() body: any) {
        const { name, description, startDate, endDate, status, steps } = body;
        const process = await this.processRepo.findOneBy({ id });
        if (!process) throw new BadRequestException("Processo não encontrado.");

        if (name) process.name = name;
        if (description !== undefined) process.description = description;
        if (startDate) process.startDate = new Date(startDate);
        if (endDate !== undefined) process.endDate = endDate ? new Date(endDate) : null;
        if (status) process.status = status;

        await this.processRepo.save(process);

        if (steps) {
            // Deleta etapas anteriores e recria na ordem nova (simplificado)
            await this.stepRepo.delete({ processId: id });
            const stepEntities = steps.map((s: any, index: number) => 
                this.stepRepo.create({
                    processId: id,
                    name: s.name,
                    description: s.description,
                    prompt: s.prompt,
                    order: s.order !== undefined ? s.order : index
                })
            );
            await this.stepRepo.save(stepEntities);
        }

        return this.processRepo.findOne({
            where: { id },
            relations: ["steps"]
        });
    }

    @Delete("processes/:id")
    @HttpCode(HttpStatus.NO_CONTENT)
    async deleteProcess(@Param("id") id: string) {
        const process = await this.processRepo.findOneBy({ id });
        if (!process) throw new BadRequestException("Processo não encontrado.");
        await this.processRepo.remove(process);
    }

    @Post("processes/:id/execute")
    async executeProcess(@Param("id") id: string) {
        return this.aiAgentsService.startProcessExecution(id);
    }

    // --- EXECUÇÕES ---

    @Get("executions")
    async getExecutions() {
        return this.aiAgentsService.getExecutionsWithCleanup();
    }

    @Post("executions/:id/resume")
    async resumeExecution(@Param("id") id: string) {
        return this.aiAgentsService.resumeProcessExecution(id);
    }

    @Post("executions/:id/cancel")
    async cancelExecution(@Param("id") id: string) {
        return this.aiAgentsService.cancelProcessExecution(id);
    }

    // --- FILA DE APROVAÇÃO ---

    @Get("approval-queue")
    async getApprovalQueue() {
        return this.approvalRepo.find({
            where: { status: "pending" },
            relations: ["processExecution", "processExecution.process", "stepExecution", "stepExecution.step"],
            order: { createdAt: "DESC" }
        });
    }

    @Get("approval-queue/:id")
    async getApprovalItem(@Param("id") id: string) {
        const item = await this.approvalRepo.findOne({
            where: { id },
            relations: ["processExecution", "processExecution.process", "stepExecution", "stepExecution.step"]
        });
        if (!item) {
            throw new BadRequestException("Item da fila de aprovação não encontrado.");
        }
        return item;
    }

    @Post("approval-queue/:id/respond")
    async respondToApproval(
        @Param("id") id: string,
        @Body() body: { action: "approved" | "rejected"; comment?: string }
    ) {
        if (!body.action || !["approved", "rejected"].includes(body.action)) {
            throw new BadRequestException("Ação inválida. Escolha 'approved' ou 'rejected'.");
        }
        return this.aiAgentsService.handleApprovalResponse(id, body.action, body.comment);
    }

    @Get("approval-queue/:id/chat")
    async getChatMessages(@Param("id") id: string) {
        return this.chatRepo.find({
            where: { approvalQueueId: id },
            order: { createdAt: "ASC" }
        });
    }

    @Post("approval-queue/:id/chat")
    async postChatMessage(
        @Param("id") id: string,
        @Body() body: { message: string }
    ) {
        if (!body.message) throw new BadRequestException("A mensagem não pode ser vazia.");
        return this.aiAgentsService.handleChatRefinement(id, body.message);
    }

    // --- LOGS DE EVENTOS ---

    @Get("event-logs")
    async getEventLogs(
        @Query("agent") agent?: string,
        @Query("status") status?: string,
        @Query("processExecutionId") processExecutionId?: string
    ) {
        const filter: any = {};
        if (agent) filter.agent = agent;
        if (status) filter.status = status;
        if (processExecutionId) {
            filter.processExecution = { id: processExecutionId };
        }

        return this.eventLogRepo.find({
            where: filter,
            relations: ["processExecution", "processExecution.process", "stepExecution", "stepExecution.step"],
            order: { createdAt: "DESC" },
            take: 100
        });
    }

    // --- MCP CAPABILITIES ---

    @Get("mcp/capabilities")
    async getMcpCapabilities() {
        return this.capabilityRepo.find({
            order: { name: "ASC" }
        });
    }

    @Put("mcp/capabilities/:id/toggle")
    async toggleMcpCapability(
        @Param("id") id: string,
        @Body() body: { active: boolean }
    ) {
        if (body.active === undefined) {
            throw new BadRequestException("O estado de ativação (active) é obrigatório.");
        }

        const capability = await this.capabilityRepo.findOneBy({ id });
        if (!capability) {
            throw new BadRequestException("Capacidade do MCP não encontrada.");
        }

        const oldActive = capability.active;
        capability.active = body.active;
        capability.updatedAt = new Date();
        const saved = await this.capabilityRepo.save(capability);

        // Registrar no log de auditoria
        await this.auditService.registerEvent({
            operation: "MCP_CAPABILITY_TOGGLED",
            moduleName: "ai-agents",
            detail: {
                capabilityId: id,
                capabilityName: capability.name,
                oldActive,
                newActive: capability.active
            }
        });

        return saved;
    }
}
