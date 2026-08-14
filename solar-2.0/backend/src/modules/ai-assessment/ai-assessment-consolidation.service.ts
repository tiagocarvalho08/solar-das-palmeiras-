import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';

import { AiAssessmentInterview } from './entities/ai-assessment-interview.entity';
import { AiAssessmentConsolidatedReport } from './entities/ai-assessment-consolidated-report.entity';
import { AiAssessmentConsolidatedPain } from './entities/ai-assessment-consolidated-pain.entity';
import { AiAssessmentConsolidatedOpportunity } from './entities/ai-assessment-consolidated-opportunity.entity';

import { ConfigurationService } from '../configuration/configuration.service';
import { AiAssessmentOpportunityService } from './ai-assessment-opportunity.service';

@Injectable()
export class AiAssessmentConsolidationService {
    private readonly logger = new Logger(AiAssessmentConsolidationService.name);

    constructor(
        @InjectRepository(AiAssessmentInterview)
        private readonly interviewRepository: Repository<AiAssessmentInterview>,
        @InjectRepository(AiAssessmentConsolidatedReport)
        private readonly reportRepository: Repository<AiAssessmentConsolidatedReport>,
        @InjectRepository(AiAssessmentConsolidatedPain)
        private readonly painRepository: Repository<AiAssessmentConsolidatedPain>,
        @InjectRepository(AiAssessmentConsolidatedOpportunity)
        private readonly opportunityRepository: Repository<AiAssessmentConsolidatedOpportunity>,
        private readonly configService: ConfigurationService,
        private readonly opportunityService: AiAssessmentOpportunityService,
    ) { }

    async runConsolidation(companyId: string = 'default-company') {
        this.logger.log(`Iniciando consolidação para empresa: ${companyId}`);
        
        // Buscar todas as entrevistas
        const interviews = await this.interviewRepository.find({
            relations: ['participant']
        });

        // Buscar relações separadamente via Manager (para evitar erro de mapping "Property not found" no TypeORM)
        for (const interview of interviews) {
            interview['systems'] = await this.interviewRepository.manager.find('AiAssessmentSystem', { where: { interview_id: interview.id } });
            interview['processes'] = await this.interviewRepository.manager.find('AiAssessmentProcess', { where: { interview_id: interview.id } });
            interview['pains'] = await this.interviewRepository.manager.find('AiAssessmentPain', { where: { interview_id: interview.id } });
            interview['opportunities'] = await this.interviewRepository.manager.find('AiAssessmentAiOpportunity', { where: { interview_id: interview.id } });
            interview['maturity'] = await this.interviewRepository.manager.find('AiAssessmentMaturity', { where: { interview_id: interview.id } });
            interview['insights'] = await this.interviewRepository.manager.find('AiAssessmentInsight', { where: { interview_id: interview.id } });
            interview['frictions'] = await this.interviewRepository.manager.find('AiAssessmentAreaFriction', { where: { interview_id: interview.id } });
        }

        if (interviews.length === 0) {
            this.logger.warn('Nenhuma entrevista encontrada para consolidação.');
            return null;
        }

        // Serializar os dados brutas
        const interviewsJsonArray = JSON.stringify(interviews, null, 2);

        // Configuração OpenAI
        let apiKey = await this.configService.getValue('ai_assessment', 'openai_api_key');
        if (!apiKey) apiKey = await this.configService.getValue('kanban', 'openai_api_key');
        if (!apiKey) apiKey = process.env.OPENAI_API_KEY;

        const model = await this.configService.getValue('ai_assessment', 'openai_model') || 'gpt-4o';
        const baseUrl = await this.configService.getValue('ai_assessment', 'openai_base_url') || 'https://api.openai.com/v1';

        // Carregar prompt
        let promptPath = path.join(process.cwd(), 'dist', 'modules', 'ai-assessment', 'prompts', 'interviews-consolidation.md');
        let fallbackPath = path.join(__dirname, 'prompts', 'interviews-consolidation.md');
        let finalPath = fs.existsSync(promptPath) ? promptPath : fallbackPath;
        let promptContent = fs.readFileSync(finalPath, 'utf-8');

        // Substituir as variáveis do prompt (mockando infos da empresa por enquanto)
        promptContent = promptContent
            .replace('{{INTERVIEWS_JSON_ARRAY}}', interviewsJsonArray)
            .replace('{{COMPANY_NAME}}', companyId)
            .replace('{{COMPANY_SECTOR}}', 'Tecnologia / Serviços')
            .replace('{{ACTIVE_CLIENTS}}', '100+')
            .replace('{{MAIN_SYSTEMS}}', 'ERP, CRM, Ferramentas Internas')
            .replace('{{TECH_STACK}}', 'NodeJS, React, Postgres');

        this.logger.log(`Disparando request para OpenAI (${model})...`);

        try {
            const response = await axios.post(
                `${baseUrl}/chat/completions`,
                {
                    model,
                    messages: [
                        { role: 'system', content: promptContent }
                    ],
                    response_format: { type: "json_object" }
                },
                { headers: { 'Authorization': `Bearer ${apiKey}` }, timeout: 120000 }
            );

            const rawContent = response.data.choices[0].message.content;
            const data = JSON.parse(rawContent);

            return await this.saveConsolidation(companyId, data);
        } catch (error) {
            this.logger.error('Erro na consolidação via OpenAI:', error.response?.data || error.message);
            throw error;
        }
    }

    private async saveConsolidation(companyId: string, data: any) {
        // Criar Relatório Principal
        const report = this.reportRepository.create({
            company_id: companyId,
            assessment_date: new Date(),
            overall_level: data.meta?.consolidated_maturity?.overall_level || 'Maturidade Intermediária',
            overall_score: data.meta?.consolidated_maturity?.overall_score || 0,
            avg_overload: data.meta?.operational_indices?.avg_overload || 0,
            avg_rework: data.meta?.operational_indices?.avg_rework || 0,
            avg_dependency: data.meta?.operational_indices?.avg_dependency || 0,
            total_lost_hours_month: data.meta?.operational_indices?.total_lost_hours_month || 0,
            monthly_inefficiency_cost_brl: data.meta?.operational_indices?.monthly_inefficiency_cost_brl || 0,
            executive_summary_central_problem: data.executive_summary?.central_problem || '',
            value_at_risk_inaction_year_brl: data.executive_summary?.value_at_risk_inaction_year_brl || 0,
            biggest_risk_of_inaction: data.executive_summary?.biggest_risk_of_inaction || ''
        });

        const savedReport = await this.reportRepository.save(report);

        // Salvar Dores
        if (data.consolidated_pains && Array.isArray(data.consolidated_pains)) {
            const pains = data.consolidated_pains.map(p => this.painRepository.create({
                report_id: savedReport.id,
                title: p.title,
                description: p.description || '',
                category: p.category || '',
                severity: p.severity || 'MEDIUM',
                operational_frequency: p.operational_frequency || 'DAILY', 
                consolidated_lost_hours_month: p.consolidated_lost_hours_month || 0,
                estimated_monthly_cost_brl: p.estimated_monthly_cost_brl || (p.consolidated_lost_hours_month || 0) * 80,
                predominant_emotion: p.predominant_emotion || '',
                consolidated_root_cause: p.consolidated_root_cause || ''
            }));
            await this.painRepository.save(pains);
        }

        // Salvar Oportunidades
        if (data.consolidated_opportunities && Array.isArray(data.consolidated_opportunities)) {
            const opportunities = data.consolidated_opportunities.map(o => this.opportunityRepository.create({
                report_id: savedReport.id,
                title: o.title,
                short_description: o.short_description,
                ai_type: o.ai_type,
                impact_level: o.impact_level,
                impact_score: o.impact_score || 0,
                complexity_score: o.complexity_score || 0,
                viability_score: o.viability_score || 0,
                matrix_quadrant: o.matrix_quadrant,
                priority_order: o.priority_order || 0,
                monthly_hours_saving: o.monthly_hours_saving || 0,
                annual_financial_gain_brl: o.annual_financial_gain_brl || 0,
                avg_ai_confidence: o.avg_ai_confidence || 0
            }));
            const savedOpportunities = await this.opportunityRepository.save(opportunities);

            // Disparar processamento detalhado em background para todas as oportunidades criadas
            setImmediate(async () => {
                for (const opp of savedOpportunities) {
                    try {
                        this.logger.log(`Gerando detalhamento automático para oportunidade: ${opp.id}`);
                        await this.opportunityService.generateOpportunityDetail(opp.id);
                    } catch (err) {
                        this.logger.error(`Erro ao gerar detalhamento automático para oportunidade ${opp.id}: ${err.message}`);
                    }
                }
            });
        }

        this.logger.log(`Relatório consolidado salvo com sucesso! ID: ${savedReport.id}`);
        return savedReport;
    }
}
