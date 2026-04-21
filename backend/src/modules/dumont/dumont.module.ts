import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DumontWorkflow } from './entities/dumont-workflow.entity';
import { DumontStep } from './entities/dumont-step.entity';
import { DumontStepExecution } from './entities/dumont-step-execution.entity';
import { DumontChatMessage } from './entities/dumont-chat-message.entity';
import { DumontOrchestratorService } from './dumont.orchestrator.service';
import { GenericStep } from './steps/generic.step';
import { DumontController } from './dumont.controller';
import { DumontAdminController } from './dumont-admin.controller';

@Module({
    imports: [
        TypeOrmModule.forFeature([
            DumontWorkflow,
            DumontStep,
            DumontStepExecution,
            DumontChatMessage,
        ]),
    ],
    controllers: [DumontController, DumontAdminController],
    providers: [
        DumontOrchestratorService,
        GenericStep,
        // Registrar os executors pelo nome de classe para o ModuleRef encontrar
        {
            provide: 'GenericStep',
            useClass: GenericStep,
        },
    ],
    exports: [DumontOrchestratorService],
})
export class DumontModule {}
