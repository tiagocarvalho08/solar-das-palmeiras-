import { Module, OnModuleInit } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiAssessmentController } from './ai-assessment.controller';
import { AiAssessmentService } from './ai-assessment.service';
import { AiAssessmentParticipant } from './entities/ai-assessment-participant.entity';
import { AiAssessmentMessage } from './entities/ai-assessment-message.entity';
import { AiAssessmentInterview } from './entities/ai-assessment-interview.entity';
import { AiAssessmentProcess } from './entities/ai-assessment-process.entity';
import { AiAssessmentPain } from './entities/ai-assessment-pain.entity';
import { AiAssessmentAreaFriction } from './entities/ai-assessment-friction.entity';
import { AiAssessmentSystem } from './entities/ai-assessment-system.entity';
import { AiAssessmentActivity } from './entities/ai-assessment-activity.entity';
import { AiAssessmentAiOpportunity } from './entities/ai-assessment-opportunity.entity';
import { AiAssessmentMaturity } from './entities/ai-assessment-maturity.entity';
import { AiAssessmentInsight } from './entities/ai-assessment-insight.entity';
import { EmailModule } from '../email/email.module';
import { ConfigurationModule } from '../configuration/configuration.module';
import { ConfigurationService } from '../configuration/configuration.service';

@Module({
    imports: [
        TypeOrmModule.forFeature([
            AiAssessmentParticipant,
            AiAssessmentMessage,
            AiAssessmentInterview,
            AiAssessmentProcess,
            AiAssessmentPain,
            AiAssessmentAreaFriction,
            AiAssessmentSystem,
            AiAssessmentActivity,
            AiAssessmentAiOpportunity,
            AiAssessmentMaturity,
            AiAssessmentInsight
        ]),
        EmailModule,
        ConfigurationModule
    ],
    controllers: [AiAssessmentController],
    providers: [AiAssessmentService],
    exports: [AiAssessmentService]
})
export class AiAssessmentModule implements OnModuleInit {
    constructor(private readonly configService: ConfigurationService) { }

    onModuleInit() {
        this.configService.registerModule({
            key: 'ai_assessment',
            labelI18nKey: 'ai_assessment:config.module_label',
            icon: 'bot',
            category: 'AI',
            items: [
                {
                    key: 'openai_api_key',
                    type: 'password',
                    labelI18nKey: 'ai_assessment:config.openai_api_key',
                    descriptionI18nKey: 'ai_assessment:config.openai_api_key_desc',
                    scope: 'GLOBAL',
                },
                {
                    key: 'openai_model',
                    type: 'text',
                    labelI18nKey: 'ai_assessment:config.openai_model',
                    defaultValue: 'gpt-4o',
                    scope: 'GLOBAL',
                },
                {
                    key: 'openai_base_url',
                    type: 'text',
                    labelI18nKey: 'ai_assessment:config.openai_base_url',
                    defaultValue: 'https://api.openai.com/v1',
                    scope: 'GLOBAL',
                },
                {
                    key: 'openai_system_prompt',
                    type: 'textarea',
                    labelI18nKey: 'ai_assessment:config.openai_system_prompt',
                    descriptionI18nKey: 'ai_assessment:config.openai_system_prompt_desc',
                    scope: 'GLOBAL'
                }
            ]
        });
    }
}
