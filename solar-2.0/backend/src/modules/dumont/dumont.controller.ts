import { Controller, Post, Get, Body, Param, UseGuards, UseInterceptors, UploadedFiles, Req, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { FilesInterceptor } from '@nestjs/platform-express';
import { DumontOrchestratorService } from './dumont.orchestrator.service';
import { InjectRepository } from '@nestjs/typeorm';
import { DumontWorkflow, WorkflowStatus } from './entities/dumont-workflow.entity';
import { StepExecutionStatus } from './entities/dumont-step-execution.entity';
import { Repository, In, Not } from 'typeorm';

@ApiTags('Dumont')
@Controller('dumont')
export class DumontController {
    constructor(
        private readonly orchestrator: DumontOrchestratorService,
        @InjectRepository(DumontWorkflow)
        private workflowRepo: Repository<DumontWorkflow>,
    ) {}

    @Get('pending')
    @ApiOperation({ summary: 'Lista os IDs e Títulos de Workflows ativos que possuem steps automatizados aguardando execução' })
    async getPendingWorkflows() {
        return this.workflowRepo.createQueryBuilder('workflow')
            .innerJoin('workflow.step_executions', 'execution')
            .innerJoin('execution.step', 'step')
            .where('workflow.status = :wfStatus', { wfStatus: WorkflowStatus.RUNNING })
            .andWhere('execution.status IN (:...execStatus)', { execStatus: [StepExecutionStatus.PENDING, StepExecutionStatus.RUNNING] })
            .andWhere('step.executor_class = :executor', { executor: 'GenericStep' })
            .select(['workflow.id', 'workflow.title'])
            .getMany();
    }

    @Post('start')
    @ApiOperation({ summary: 'Inicia um novo atendimento de demanda' })
    async start(@Body() body: { title: string; userId: string; accountId?: string }, @Req() req?: any) {
        const actualUserId = body.userId === 'current' ? req?.user?.id : body.userId;
        const wf = await this.orchestrator.startWorkflow(body.title, actualUserId, body.accountId);
        // Recarregar com todas as relations para o frontend
        return this.workflowRepo.findOne({
            where: { id: wf.id },
            relations: ['messages', 'step_executions', 'step_executions.step'],
        });
    }

    @Get('history/:userId')
    @ApiOperation({ summary: 'Retorna o histórico de atendimentos do usuário' })
    async getHistory(
        @Param('userId') userId: string,
        @Query('accountId') accountId?: string,
        @Query('deleted') deleted?: string,
        @Req() req?: any
    ) {
        const actualUserId = userId === 'current' ? req?.user?.id : userId;
        const whereClause: any = { 
            user_id: actualUserId,
            is_deleted: deleted === 'true'
        };
        if (accountId) {
            whereClause.account_id = accountId;
        }
        return this.workflowRepo.find({
            where: whereClause,
            order: { created_at: 'DESC' },
            relations: ['messages', 'step_executions', 'step_executions.step'],
        });
    }

    @Post('message/:workflowId')
    @UseInterceptors(FilesInterceptor('files', 5))
    @ApiOperation({ summary: 'Envia uma mensagem para um workflow em andamento' })
    async sendMessage(
        @Param('workflowId') workflowId: string,
        @Body() body: { content: string },
        @UploadedFiles() files?: Express.Multer.File[],
    ) {
        await this.orchestrator.handleUserInput(workflowId, body.content, files);
        // Retornar workflow atualizado com todas as relations
        return this.workflowRepo.findOne({
            where: { id: workflowId },
            relations: ['messages', 'step_executions', 'step_executions.step'],
        });
    }

    @Post(':workflowId/stop')
    @ApiOperation({ summary: 'Interrompe a execução atual do workflow (suspende)' })
    async stop(@Param('workflowId') workflowId: string) {
        await this.orchestrator.suspendWorkflow(workflowId);
        return { success: true };
    }

    @Post(':workflowId/restore')
    @ApiOperation({ summary: 'Recupera um workflow da lixeira' })
    async restore(@Param('workflowId') workflowId: string) {
        await this.workflowRepo.update(workflowId, { is_deleted: false });
        return { success: true };
    }

    @Post(':workflowId/delete')
    @ApiOperation({ summary: 'Remove logicamente um workflow' })
    async softDelete(@Param('workflowId') workflowId: string) {
        await this.workflowRepo.update(workflowId, { is_deleted: true });
        return { success: true };
    }

    @Get(':workflowId')
    @ApiOperation({ summary: 'Retorna o estado atual de um workflow' })
    async getWorkflow(@Param('workflowId') workflowId: string) {
        return this.workflowRepo.findOne({
            where: { id: workflowId },
            relations: ['messages', 'step_executions', 'step_executions.step'],
        });
    }
}
