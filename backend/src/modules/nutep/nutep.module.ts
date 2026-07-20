import { Module, OnModuleInit } from '@nestjs/common';
import { NutepController } from './nutep.controller';
import { NutepService } from './nutep.service';
import { ConfigurationModule } from '../configuration/configuration.module';
import { ConfigurationService } from '../configuration/configuration.service';
import { AuditModule } from '../audit/audit.module';

@Module({
    imports: [
        ConfigurationModule,
        AuditModule
    ],
    controllers: [NutepController],
    providers: [NutepService],
    exports: [NutepService]
})
export class NutepModule implements OnModuleInit {
    constructor(private readonly configService: ConfigurationService) {}

    onModuleInit() {
        this.configService.registerModule({
            key: 'nutep',
            labelI18nKey: 'Configurações Nutep',
            icon: 'FlaskConical',
            category: 'AI',
            items: [
                {
                    key: 'openai_api_key',
                    type: 'password',
                    labelI18nKey: 'Chave de API OpenAI',
                    descriptionI18nKey: 'Chave secreta para comunicação com a OpenAI para extração de laudos via OCR (herda do Kanban ou Agentes de IA se vazio).',
                    defaultValue: '',
                    scope: 'GLOBAL',
                },
                {
                    key: 'openai_model',
                    type: 'text',
                    labelI18nKey: 'Modelo OpenAI',
                    descriptionI18nKey: 'Modelo a utilizar para OCR (padrão: gpt-4o-mini).',
                    defaultValue: 'gpt-4o-mini',
                    scope: 'GLOBAL',
                }
            ]
        });
    }
}
