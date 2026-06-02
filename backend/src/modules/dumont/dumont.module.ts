import { Module, OnModuleInit } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DumontWorkflow } from './entities/dumont-workflow.entity';
import { DumontStep } from './entities/dumont-step.entity';
import { DumontStepExecution } from './entities/dumont-step-execution.entity';
import { DumontChatMessage } from './entities/dumont-chat-message.entity';
import { DumontGithubConfig } from './entities/dumont-github-config.entity';
import { DumontAccount } from './entities/dumont-account.entity';
import { DumontStatementEntry } from './entities/dumont-statement-entry.entity';
import { DumontOrchestratorService } from './dumont.orchestrator.service';
import { DumontAccountService } from './dumont-account.service';
import { DumontStatementService } from './dumont-statement.service';
import { GenericStep } from './steps/generic.step';
import { AIStep } from './steps/ai.step';
import { DumontController } from './dumont.controller';
import { DumontAdminController } from './dumont-admin.controller';
import { DumontConfigController } from './dumont-config.controller';
import { DumontExternalController } from './dumont-external.controller';
import { DumontAccountController } from './dumont-account.controller';
import { DumontStatementController } from './dumont-statement.controller';
import { AuditModule } from '../audit/audit.module';
import { ConfigurationModule } from '../configuration/configuration.module';
import { ConfigurationService } from '../configuration/configuration.service';
import { OrganizationalUnitModule } from '../organizational-unit/organizational-unit.module';
import { UsersModule } from '../users/users.module';

@Module({
    imports: [
        AuditModule,
        ConfigurationModule,
        OrganizationalUnitModule,
        UsersModule,
        TypeOrmModule.forFeature([
            DumontWorkflow,
            DumontStep,
            DumontStepExecution,
            DumontChatMessage,
            DumontGithubConfig,
            DumontAccount,
            DumontStatementEntry,
        ]),
    ],
    controllers: [
        DumontAccountController,
        DumontStatementController,
        DumontAdminController,
        DumontConfigController,
        DumontExternalController,
        DumontController,
    ],
    providers: [
        DumontOrchestratorService,
        DumontAccountService,
        DumontStatementService,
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
    exports: [DumontOrchestratorService, DumontAccountService, DumontStatementService],
})
export class DumontModule implements OnModuleInit {
    constructor(private readonly configService: ConfigurationService) {}

    onModuleInit() {
        this.configService.registerModule({
            key: 'dumont',
            labelI18nKey: 'dumont:config.module_label',
            icon: 'bot',
            category: 'AI',
            items: [
                {
                    key: 'openai_api_key',
                    type: 'password',
                    labelI18nKey: 'dumont:config.openai_api_key',
                    descriptionI18nKey: 'dumont:config.openai_api_key_desc',
                    scope: 'GLOBAL',
                },
                {
                    key: 'openai_model',
                    type: 'text',
                    labelI18nKey: 'dumont:config.openai_model',
                    defaultValue: 'gpt-4o-mini',
                    scope: 'GLOBAL',
                },
                {
                    key: 'openai_base_url',
                    type: 'text',
                    labelI18nKey: 'dumont:config.openai_base_url',
                    defaultValue: 'https://api.openai.com/v1',
                    scope: 'GLOBAL',
                },
                {
                    key: 'openai_debug_enabled',
                    type: 'boolean',
                    labelI18nKey: 'dumont:config.openai_debug_enabled',
                    defaultValue: 'false',
                    scope: 'GLOBAL',
                }
            ]
        });
    }
}
