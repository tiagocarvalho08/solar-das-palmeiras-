import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DumontWorkflow } from './entities/dumont-workflow.entity';
import { DumontStep } from './entities/dumont-step.entity';
import { DumontStepExecution } from './entities/dumont-step-execution.entity';
import { DumontChatMessage } from './entities/dumont-chat-message.entity';
import { DumontGithubConfig } from './entities/dumont-github-config.entity';
import { DumontOrchestratorService } from './dumont.orchestrator.service';
import { GenericStep } from './steps/generic.step';
import { AIStep } from './steps/ai.step';
import { DumontController } from './dumont.controller';
import { DumontAdminController } from './dumont-admin.controller';
import { DumontConfigController } from './dumont-config.controller';
import { DumontExternalController } from './dumont-external.controller';
import { AuditModule } from '../audit/audit.module';
import { ConfigurationModule } from '../configuration/configuration.module';

@Module({
    imports: [
        AuditModule,
        ConfigurationModule,
        TypeOrmModule.forFeature([
            DumontWorkflow,
            DumontStep,
            DumontStepExecution,
            DumontChatMessage,
            DumontGithubConfig,
        ]),
    ],
    controllers: [DumontController, DumontAdminController, DumontConfigController, DumontExternalController],
    providers: [
        DumontOrchestratorService,
        GenericStep,
        AIStep,
        // Registrar os executors pelo nome de classe para o ModuleRef encontrar
        {
            provide: 'GenericStep',
            useClass: GenericStep,
        },
        {
            provide: 'AIStep',
            useClass: AIStep,
        },
    ],
    exports: [DumontOrchestratorService],
})
export class DumontModule {}
