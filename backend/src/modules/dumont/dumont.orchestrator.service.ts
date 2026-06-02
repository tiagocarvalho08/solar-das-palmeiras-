import { Injectable, Logger, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, IsNull, MoreThan, In } from 'typeorm';
import { DumontWorkflow, WorkflowStatus } from './entities/dumont-workflow.entity';
import { DumontStep } from './entities/dumont-step.entity';
import { DumontStepExecution, StepExecutionStatus } from './entities/dumont-step-execution.entity';
import { DumontChatMessage } from './entities/dumont-chat-message.entity';
import { DumontAccount } from './entities/dumont-account.entity';
import { ModuleRef } from '@nestjs/core';
import { IDumontStep } from './steps/step.interface';

@Injectable()
export class DumontOrchestratorService {
    private readonly logger = new Logger(DumontOrchestratorService.name);

    async resetWorkflow(workflowId: string): Promise<void> {
        this.logger.log(`Resetting workflow ${workflowId}`);
        // Limpar execuções e mensagens
        await this.executionRepo.delete({ workflow_id: workflowId });
        await this.chatRepo.delete({ workflow_id: workflowId });
        
        // Resetar status e contexto
        await this.workflowRepo.update(workflowId, {
            status: WorkflowStatus.RUNNING,
            current_step_id: null,
            context: {}, // Ou manter partes do contexto? Por segurança, limpamos.
        });

        await this.sendSystemMessage(workflowId, 'O fluxo foi reiniciado. Como posso ajudar com sua nova demanda?');
    }

    async suspendWorkflow(workflowId: string): Promise<void> {
        this.logger.log(`Suspending workflow ${workflowId}`);
        
        // Encontrar a execução ativa
        const activeExec = await this.executionRepo.findOne({
            where: [
                { workflow_id: workflowId, status: StepExecutionStatus.RUNNING },
                { workflow_id: workflowId, status: StepExecutionStatus.PENDING }
            ],
            order: { created_at: 'DESC' }
        });

        if (activeExec) {
            await this.executionRepo.update(activeExec.id, {
                status: StepExecutionStatus.SUSPENDED
            });
            await this.sendSystemMessage(workflowId, 'Processamento interrompido. Chat liberado para o usuário.');
        } else {
            this.logger.warn(`No active execution to suspend for workflow ${workflowId}`);
        }
    }

    constructor(
        @InjectRepository(DumontWorkflow)
        private workflowRepo: Repository<DumontWorkflow>,
        @InjectRepository(DumontStep)
        private stepRepo: Repository<DumontStep>,
        @InjectRepository(DumontStepExecution)
        private executionRepo: Repository<DumontStepExecution>,
        @InjectRepository(DumontChatMessage)
        private chatRepo: Repository<DumontChatMessage>,
        @InjectRepository(DumontAccount)
        private accountRepo: Repository<DumontAccount>,
        private moduleRef: ModuleRef,
        private dataSource: DataSource,
    ) {}

    async startWorkflow(title: string, userId: string, accountId?: string, initialContext: any = {}): Promise<DumontWorkflow> {
        if (accountId) {
            const account = await this.accountRepo.findOne({ where: { id: accountId } });
            if (account && account.end_date && new Date() >= new Date(account.end_date)) {
                throw new ForbiddenException('Esta conta foi encerrada e não aceita a inicialização de novas demandas.');
            }
        }

        const workflow = this.workflowRepo.create({
            title,
            user_id: userId,
            account_id: accountId || null,
            status: WorkflowStatus.RUNNING,
            context: initialContext,
        });

        const savedWorkflow = await this.workflowRepo.save(workflow);

        // Disparar o primeiro step ativo baseado na ordem
        const firstStep = await this.stepRepo.findOne({ 
            where: { is_active: true },
            order: { order: 'ASC' }
        });
        if (firstStep) {
            await this.executeStep(savedWorkflow.id, firstStep.id);
        }

        return savedWorkflow;
    }

    async executeStep(workflowId: string, stepId: string): Promise<void> {
        const workflow = await this.workflowRepo.findOne({ where: { id: workflowId } });
        const step = await this.stepRepo.findOne({ where: { id: stepId } });

        if (!workflow || !step) {
            this.logger.error(`Workflow ${workflowId} ou Step ${stepId} não encontrado.`);
            return;
        }

        // Criar registro de execução
        const execution = this.executionRepo.create({
            workflow_id: workflowId,
            step_id: stepId,
            status: StepExecutionStatus.RUNNING,
            started_at: new Date(),
            input_data: workflow.context,
        });

        const savedExecution = await this.executionRepo.save(execution);

        // Atualizar workflow com o step atual
        await this.workflowRepo.update(workflowId, { current_step_id: stepId });

        try {
            // Resolver o executor via ModuleRef (DI do NestJS)
            const executor = this.moduleRef.get<IDumontStep>(step.executor_class, { strict: false });
            
            if (!executor) {
                throw new Error(`Executor ${step.executor_class} não registrado.`);
            }

            const result = await executor.execute(workflowId, workflow.context);

            if (result.success) {
                await this.executionRepo.update(savedExecution.id, {
                    status: StepExecutionStatus.COMPLETED,
                    finished_at: new Date(),
                    output_data: result.outputData,
                });

                // Atualizar contexto do workflow
                const updatedContext = { ...workflow.context, ...result.outputData };
                await this.workflowRepo.update(workflowId, { context: updatedContext });

                // Ir para o próximo step se houver
                if (result.nextStepId) {
                    await this.executeStep(workflowId, result.nextStepId);
                } else {
                    // Buscar próximo step ativo baseado na ordem
                    const nextStep = await this.stepRepo.findOne({ 
                        where: { 
                            order: MoreThan(step.order),
                            is_active: true 
                        },
                        order: { order: 'ASC' }
                    });
                    if (nextStep) {
                        await this.executeStep(workflowId, nextStep.id);
                    } else {
                        await this.workflowRepo.update(workflowId, { status: WorkflowStatus.COMPLETED });
                        await this.sendSystemMessage(workflowId, "Workflow finalizado com sucesso.");
                    }
                }
            } else if (result.waitReason) {
                // Step em espera por input ou intervenção
                await this.executionRepo.update(savedExecution.id, {
                    status: result.status || StepExecutionStatus.PENDING,
                });
                if (result.message) {
                    await this.sendSystemMessage(workflowId, result.message);
                }
            } else {
                throw new Error(result.message || 'Erro desconhecido no step.');
            }
        } catch (error) {
            this.logger.error(`Erro ao executar step ${step.title}: ${error.message}`);
            await this.executionRepo.update(savedExecution.id, {
                status: StepExecutionStatus.FAILED,
                output_data: { error: error.message },
            });
            await this.sendSystemMessage(workflowId, `Erro: ${error.message}`);
        }
    }

    private async sendSystemMessage(workflowId: string, content: string) {
        await this.sendSystemMessageWithMetadata(workflowId, content);
    }

    async sendSystemMessageWithMetadata(workflowId: string, content: string, metadata: any = null) {
        this.logger.debug(`[System Message] WF:${workflowId} -> ${content} (Metadata: ${!!metadata})`);
        const msg = this.chatRepo.create({
            workflow_id: workflowId,
            sender: 'bot',
            content,
            metadata,
        });
        await this.chatRepo.save(msg);
        // TODO: Emitir via WebSocket para update em tempo real
    }

    async handleUserInput(workflowId: string, input: string, files?: Express.Multer.File[]): Promise<void> {
        const workflow = await this.workflowRepo.findOne({ where: { id: workflowId } });
        if (!workflow) throw new NotFoundException('Workflow não encontrado');

        let metadata: any = null;
        if (files && files.length > 0) {
            metadata = {
                attachments: files.map(f => ({
                    name: f.originalname,
                    mime: f.mimetype,
                    data: `data:${f.mimetype};base64,${f.buffer.toString('base64')}`
                }))
            };
        }

        // Salvar mensagem do usuário
        await this.chatRepo.save(this.chatRepo.create({
            workflow_id: workflowId,
            sender: 'user',
            content: input || 'Arquivos anexados.',
            metadata: metadata,
        }));

        // Verificar se existem execuções ativas
        const executions = await this.executionRepo.find({
            where: { workflow_id: workflowId },
            order: { created_at: 'DESC' },
        });

        // Se não houver execuções (caso raro com o novo fluxo), salvar o input e tentar disparar
        if (executions.length === 0) {
            await this.workflowRepo.update(workflowId, {
                context: { ...workflow.context, userDemand: input },
            });

            const firstStep = await this.stepRepo.findOne({ 
                where: { is_active: true },
                order: { order: 'ASC' }
            });
            if (firstStep) {
                this.executeStep(workflowId, firstStep.id).catch(e => {
                    this.logger.error(`Falha no processamento background do step inicial ${firstStep.id}`, e);
                });
            }
            return;
        }

        // Se existe uma execução PENDING ou SUSPENDED, salvar no contexto
        const activeExec = executions.find(e => e.status === StepExecutionStatus.PENDING || e.status === StepExecutionStatus.SUSPENDED);
        if (activeExec) {
            // Atualizar contexto com a resposta do usuário
            await this.workflowRepo.update(workflowId, {
                context: { ...workflow.context, [`step_${activeExec.step_id}_response`]: input },
            });
            
            // Verificar se o step atual é um AIStep. Se for, re-executar automaticamente
            const activeStepDef = await this.stepRepo.findOne({ where: { id: activeExec.step_id } });
            if (activeStepDef && activeStepDef.executor_class === 'AIStep') {
                // Finaliza a execução atual que estava aguardando
                await this.executionRepo.update(activeExec.id, { status: StepExecutionStatus.COMPLETED });
                // Re-executa o step de forma assíncrona para a IA processar a nova mensagem
                this.executeStep(workflowId, activeStepDef.id).catch(e => {
                    this.logger.error(`Falha no processamento background do step ${activeStepDef.id}`, e);
                });
                return;
            }

            // Se for GenericStep (admin humano) ou similar
            if (activeExec.status === StepExecutionStatus.SUSPENDED) {
                this.executionRepo.update(activeExec.id, { status: StepExecutionStatus.PENDING }).catch(e => {
                    this.logger.error(`Falha ao atualizar status da execução em background ${activeExec.id}`, e);
                });
            }
            // NÃO avançamos automaticamente. O admin decidirá via painel.
            return;
        }

        // Se o plano for recusado, voltar para o primeiro step
        if (input.toLowerCase().includes('recusado') || input.toLowerCase().includes('rejeitado')) {
            const firstStep = await this.stepRepo.findOne({ 
                where: { is_active: true },
                order: { order: 'ASC' }
            });
            if (firstStep) {
                await this.sendSystemMessage(workflowId, 'Reiniciando análise conforme solicitado.');
                await this.executeStep(workflowId, firstStep.id);
                return;
            }
        }
    }

    async jumpToStep(workflowId: string, stepIdOrKey: string, reason: string): Promise<void> {
        this.logger.log(`Forcing jump to step ${stepIdOrKey} for workflow ${workflowId}. Reason: ${reason}`);

        // Buscar o workflow
        const workflow = await this.workflowRepo.findOne({ where: { id: workflowId } });
        if (!workflow) throw new NotFoundException('Workflow não encontrado');

        // Verifica se a string é um UUID válido para não quebrar o Postgres
        const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(stepIdOrKey);

        let step = await this.stepRepo.findOne({ 
            where: isUuid 
                ? [{ id: stepIdOrKey }, { key: stepIdOrKey }] // Se for UUID, busca nos dois
                : { key: stepIdOrKey }                        // Se não for, busca só pela Key
        });

        if (!step) {
            throw new NotFoundException(`Step ${stepIdOrKey} não encontrado.`);
        }

        // Cancelar execuções pendentes/em execução
        await this.executionRepo.update(
            { 
                workflow_id: workflowId, 
                status: In([StepExecutionStatus.PENDING, StepExecutionStatus.RUNNING, StepExecutionStatus.SUSPENDED]) 
            },
            { status: StepExecutionStatus.CANCELLED }
        );

        await this.sendSystemMessage(workflowId, `Transição externa: O fluxo foi movido para o passo "${step.title}".`);
        
        // Iniciar execução do novo step
        await this.executeStep(workflowId, step.id);
    }
}
