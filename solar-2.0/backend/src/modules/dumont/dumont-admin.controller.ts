import { Controller, Post, Get, Body, Param, Put, Delete, Query } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { DumontStep } from './entities/dumont-step.entity';
import { DumontWorkflow } from './entities/dumont-workflow.entity';
import { DumontStepExecution } from './entities/dumont-step-execution.entity';
import { Repository, MoreThan } from 'typeorm';
import { DumontOrchestratorService } from './dumont.orchestrator.service';
import * as fs from 'fs';
import * as path from 'path';

@ApiTags('Dumont Admin')
@Controller('dumont/admin')
export class DumontAdminController {
    constructor(
        @InjectRepository(DumontStep)
        private stepRepo: Repository<DumontStep>,
        @InjectRepository(DumontWorkflow)
        private workflowRepo: Repository<DumontWorkflow>,
        @InjectRepository(DumontStepExecution)
        private executionRepo: Repository<DumontStepExecution>,
        private orchestrator: DumontOrchestratorService,
    ) {}

    // CRUD de Definições de Steps
    @Get('steps')
    @ApiOperation({ summary: 'Lista todas as definições de steps' })
    async listSteps() {
        return this.stepRepo.find({ order: { order: 'ASC' } });
    }

    @Get('prompts')
    @ApiOperation({ summary: 'Lista os arquivos de prompt do Dumont' })
    async listPrompts() {
        let promptsDir = path.join(__dirname, 'prompts');
        if (!fs.existsSync(promptsDir)) {
            const srcPath = path.join(process.cwd(), 'src', 'modules', 'dumont', 'prompts');
            if (fs.existsSync(srcPath)) {
                promptsDir = srcPath;
            }
        }

        if (!fs.existsSync(promptsDir)) {
            return [];
        }

        try {
            const files = fs.readdirSync(promptsDir);
            return files
                .filter(file => file.endsWith('.md'))
                .map(file => ({
                    filename: file,
                    name: file.replace('.md', '').split('-').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' '),
                }));
        } catch (error) {
            return [];
        }
    }

    @Post('steps/reorder')
    @ApiOperation({ summary: 'Reordena definições de steps em lote' })
    async reorderSteps(@Body() body: { ids: string[] }) {
        for (let i = 0; i < body.ids.length; i++) {
            await this.stepRepo.update(body.ids[i], { order: i * 10 });
        }
        return { success: true };
    }

    @Post('steps')
    @ApiOperation({ summary: 'Cria uma nova definição de step' })
    async createStep(@Body() data: Partial<DumontStep>) {
        const step = this.stepRepo.create(data);
        return this.stepRepo.save(step);
    }

    @Put('steps/:id')
    @ApiOperation({ summary: 'Atualiza uma definição de step' })
    async updateStep(@Param('id') id: string, @Body() data: Partial<DumontStep>) {
        await this.stepRepo.update(id, data);
        return this.stepRepo.findOne({ where: { id } });
    }

    @Delete('steps/:id')
    @ApiOperation({ summary: 'Remove logicamente uma definição de step' })
    async deleteStep(@Param('id') id: string) {
        await this.stepRepo.softDelete(id);
        return { success: true };
    }

    // Gestão de Execuções
    @Get('workflows/active')
    @ApiOperation({ summary: 'Lista workflows ativos para intervenção' })
    async listActiveWorkflows() {
        return this.workflowRepo.find({
            where: { is_deleted: false },
            relations: ['step_executions', 'step_executions.step'],
            order: { created_at: 'DESC' },
        });
    }

    @Get('workflows/:id')
    @ApiOperation({ summary: 'Obtém detalhes de um workflow para intervenção' })
    async getWorkflowDetail(@Param('id') id: string) {
        return this.workflowRepo.findOne({
            where: { id },
            relations: ['messages', 'step_executions', 'step_executions.step'],
            order: {
                messages: { created_at: 'ASC', id: 'ASC' },
                step_executions: { created_at: 'ASC' }
            }
        });
    }

    @Post('intervene/:executionId')
    @ApiOperation({ summary: 'Grava uma resposta manual (ou lote de artefatos) para um step em execução' })
    async intervene(
        @Param('executionId') executionId: string,
        @Body() body: { outputData?: any; artifacts?: Array<{ type: string; content: string }>; nextStepId?: string; stayInStep?: boolean },
    ) {
        const execution = await this.executionRepo.findOne({
            where: { id: executionId },
            relations: ['workflow'],
        });

        if (!execution) throw new Error('Execução não encontrada');

        // 1. Processar Lote de Artefatos se existir
        if (body.artifacts && body.artifacts.length > 0) {
            for (const item of body.artifacts) {
                // Criar mensagem com metadados para cada item do lote
                // O await garante que o created_at tenha uma leve diferença sequencial no banco
                await this.orchestrator.sendSystemMessageWithMetadata(
                    execution.workflow_id, 
                    item.content,
                    { type: item.type }
                );
            }
        } 
        // 2. Fallback para outputData único (legado/simples)
        else if (body.outputData?.content) {
            await this.orchestrator.sendSystemMessageWithMetadata(
                execution.workflow_id, 
                body.outputData.content,
                { type: body.outputData.type }
            );
        }

        // Se for para ficar no step, atualizar para SUSPENDED para liberar o chat do cliente mas manter ativo no admin
        if (body.stayInStep) {
            await this.executionRepo.update(executionId, {
                status: 'SUSPENDED' as any,
                output_data: body.artifacts || body.outputData,
            });
        }
            // Se não for para ficar no step, atualizar para concluído e seguir
            else {
                // Atualizar o status da execução para concluído
                await this.executionRepo.update(executionId, {
                    status: 'COMPLETED' as any,
                    finished_at: new Date(),
                    output_data: body.artifacts || body.outputData,
                });

                // Notificar o orquestrador para seguir para o próximo step
                if (body.nextStepId) {
                    await this.orchestrator.executeStep(execution.workflow_id, body.nextStepId);
                } else {
                    // Buscar o step atual para saber a ordem
                    const currentStep = await this.stepRepo.findOne({ where: { id: execution.step_id } });
                    
                    // Tenta achar o sucessor pelo campo 'order'
                    const nextStep = await this.stepRepo.findOne({ 
                        where: { 
                            order: MoreThan(currentStep?.order || 0),
                            is_active: true 
                        },
                        order: { order: 'ASC' }
                    });

                    if (nextStep) {
                        await this.orchestrator.executeStep(execution.workflow_id, nextStep.id);
                    } else {
                        // Sem próximo step → workflow concluído
                        await this.workflowRepo.update(execution.workflow_id, {
                            status: 'COMPLETED' as any,
                        });
                    }
                }
            }
        return { success: true };
    }

    @Post('workflows/:id/jump')
    @ApiOperation({ summary: 'Força o workflow a ir para um step específico' })
    async jumpToStep(@Param('id') id: string, @Body() body: { stepId: string }) {
        // Garantir que o status do workflow seja RUNNING se estava COMPLETED ou FAILED
        await this.workflowRepo.update(id, { 
            status: 'RUNNING' as any,
            current_step_id: body.stepId 
        });
        
        // Disparar a execução do step via orquestrador
        await this.orchestrator.executeStep(id, body.stepId);
        return { success: true };
    }

    @Post('workflows/:id/reset')
    @ApiOperation({ summary: 'Reseta um workflow para o estado inicial' })
    async resetWorkflow(@Param('id') id: string) {
        await this.orchestrator.resetWorkflow(id);
        return { success: true };
    }

    @Delete('workflows/:id')
    @ApiOperation({ summary: 'Remove logicamente um workflow' })
    async deleteWorkflow(@Param('id') id: string) {
        await this.workflowRepo.update(id, { is_deleted: true });
        return { success: true };
    }
}
