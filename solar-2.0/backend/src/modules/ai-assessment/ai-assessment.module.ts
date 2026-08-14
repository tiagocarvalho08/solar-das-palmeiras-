import { Module, OnModuleInit } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiAssessmentController } from './ai-assessment.controller';
import { AiAssessmentService } from './ai-assessment.service';
import { AiAssessmentConsolidationService } from './ai-assessment-consolidation.service';
import { AiAssessmentOpportunityService } from './ai-assessment-opportunity.service';
import { AiAssessmentAnalyticsService } from './ai-assessment-analytics.service';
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
import { AiAssessmentConsolidatedReport } from './entities/ai-assessment-consolidated-report.entity';
import { AiAssessmentConsolidatedPain } from './entities/ai-assessment-consolidated-pain.entity';
import { AiAssessmentConsolidatedOpportunity } from './entities/ai-assessment-consolidated-opportunity.entity';
import { AiAssessmentOpportunityDetail } from './entities/ai-assessment-opportunity-detail.entity';
import { EmailModule } from '../email/email.module';
import { ConfigurationModule } from '../configuration/configuration.module';
import { ConfigurationService } from '../configuration/configuration.service';
import { AuditModule } from '../audit/audit.module';

import { AiAssessmentAudioService } from './ai-assessment-audio.service';
import { AiAssessmentPdfService } from './ai-assessment-pdf.service';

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
            AiAssessmentInsight,
            AiAssessmentConsolidatedReport,
            AiAssessmentConsolidatedPain,
            AiAssessmentConsolidatedOpportunity,
            AiAssessmentOpportunityDetail
        ]),
        EmailModule,
        ConfigurationModule,
        AuditModule
    ],
    controllers: [AiAssessmentController],
    providers: [
        AiAssessmentService, 
        AiAssessmentConsolidationService, 
        AiAssessmentAnalyticsService, 
        AiAssessmentAudioService, 
        AiAssessmentPdfService,
        AiAssessmentOpportunityService
    ],
    exports: [
        AiAssessmentService, 
        AiAssessmentConsolidationService, 
        AiAssessmentAnalyticsService, 
        AiAssessmentAudioService, 
        AiAssessmentPdfService,
        AiAssessmentOpportunityService
    ]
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
                },
                {
                    key: 'openai_extraction_prompt',
                    type: 'textarea',
                    labelI18nKey: 'ai_assessment:config.openai_extraction_prompt',
                    descriptionI18nKey: 'ai_assessment:config.openai_extraction_prompt_desc',
                    scope: 'GLOBAL'
                },
                {
                    key: 'openai_strategic_prompt',
                    type: 'textarea',
                    labelI18nKey: 'ai_assessment:config.openai_strategic_prompt',
                    descriptionI18nKey: 'ai_assessment:config.openai_strategic_prompt_desc',
                    scope: 'GLOBAL'
                },
                {
                    key: 'show_maturity_in_ia',
                    type: 'boolean',
                    labelI18nKey: 'ai_assessment:config.show_maturity_in_ia',
                    descriptionI18nKey: 'ai_assessment:config.show_maturity_in_ia_desc',
                    defaultValue: 'false',
                    scope: 'GLOBAL'
                },
                {
                    key: 'show_journeys_in_ia',
                    type: 'boolean',
                    labelI18nKey: 'Exibir Jornadas Operacionais',
                    defaultValue: 'true',
                    scope: 'GLOBAL'
                },
                {
                    key: 'show_kpi_interviews',
                    type: 'boolean',
                    labelI18nKey: 'Exibir KPI Entrevistas',
                    defaultValue: 'true',
                    scope: 'GLOBAL'
                },
                {
                    key: 'show_kpi_areas',
                    type: 'boolean',
                    labelI18nKey: 'Exibir KPI Áreas',
                    defaultValue: 'true',
                    scope: 'GLOBAL'
                },
                {
                    key: 'show_kpi_pains',
                    type: 'boolean',
                    labelI18nKey: 'Exibir KPI Dores',
                    defaultValue: 'true',
                    scope: 'GLOBAL'
                },
                {
                    key: 'show_kpi_opportunities',
                    type: 'boolean',
                    labelI18nKey: 'Exibir KPI Oportunidades',
                    defaultValue: 'true',
                    scope: 'GLOBAL'
                },
                {
                    key: 'show_kpi_quick_wins',
                    type: 'boolean',
                    labelI18nKey: 'Exibir KPI Quick Wins',
                    defaultValue: 'true',
                    scope: 'GLOBAL'
                },
                {
                    key: 'show_kpi_roi',
                    type: 'boolean',
                    labelI18nKey: 'Exibir KPI ROI Estimado',
                    defaultValue: 'true',
                    scope: 'GLOBAL'
                },
                {
                    key: 'show_kpi_hours_saved',
                    type: 'boolean',
                    labelI18nKey: 'Exibir KPI Horas Salvas',
                    defaultValue: 'true',
                    scope: 'GLOBAL'
                },
                {
                    key: 'show_financial_numbers',
                    type: 'boolean',
                    labelI18nKey: 'Exibir Dados Financeiros e Métricas',
                    defaultValue: 'true',
                    scope: 'GLOBAL'
                }
            ]
        });
    }
}
