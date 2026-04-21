import { Injectable } from '@nestjs/common';
import { IDumontStep, StepResult } from './step.interface';
import { InjectRepository } from '@nestjs/typeorm';
import { DumontStepExecution, StepExecutionStatus } from '../entities/dumont-step-execution.entity';
import { Repository } from 'typeorm';

@Injectable()
export class GenericStep implements IDumontStep {
    constructor(
        @InjectRepository(DumontStepExecution)
        private executionRepo: Repository<DumontStepExecution>,
    ) {}

    async execute(workflowId: string, inputData: any): Promise<StepResult> {
        // Simular um tempo de processamento para parecer uma IA real
        await new Promise(resolve => setTimeout(resolve, 2000));

        // Por padrão, o Step Genérico aguarda intervenção
        return {
            success: false,
            waitReason: 'ADMIN_INTERVENTION',
            message: 'Aguardando definição manual do conteúdo deste step.',
        };
    }

    async resolve(executionId: string, outputData: any): Promise<StepResult> {
        // Método chamado pelo Admin Controller para destravar o step
        return {
            success: true,
            outputData: outputData,
        };
    }
}
