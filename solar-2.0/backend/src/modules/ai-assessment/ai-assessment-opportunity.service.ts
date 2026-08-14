import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';

import { AiAssessmentConsolidatedOpportunity } from './entities/ai-assessment-consolidated-opportunity.entity';
import { AiAssessmentOpportunityDetail } from './entities/ai-assessment-opportunity-detail.entity';
import { ConfigurationService } from '../configuration/configuration.service';
import { AiAssessmentConsolidatedReport } from './entities/ai-assessment-consolidated-report.entity';
import { AiAssessmentConsolidatedPain } from './entities/ai-assessment-consolidated-pain.entity';

@Injectable()
export class AiAssessmentOpportunityService {
    private readonly logger = new Logger(AiAssessmentOpportunityService.name);

    constructor(
        @InjectRepository(AiAssessmentConsolidatedOpportunity)
        private readonly opportunityRepository: Repository<AiAssessmentConsolidatedOpportunity>,
        @InjectRepository(AiAssessmentOpportunityDetail)
        private readonly detailRepository: Repository<AiAssessmentOpportunityDetail>,
        @InjectRepository(AiAssessmentConsolidatedReport)
        private readonly reportRepository: Repository<AiAssessmentConsolidatedReport>,
        @InjectRepository(AiAssessmentConsolidatedPain)
        private readonly painRepository: Repository<AiAssessmentConsolidatedPain>,
        private readonly configService: ConfigurationService,
    ) {}

    async generateOpportunityDetail(opportunityId: string) {
        this.logger.log(`Gerando Detalhamento Tático para a Oportunidade Consolidada: ${opportunityId}`);

        const opportunity = await this.opportunityRepository.findOne({ where: { id: opportunityId } });
        if (!opportunity) throw new NotFoundException('Oportunidade consolidada não encontrada.');

        const report = await this.reportRepository.findOne({ where: { id: opportunity.report_id } });
        if (!report) throw new BadRequestException('Relatório da oportunidade não encontrado.');

        const pains = await this.painRepository.find({ where: { report_id: report.id } });

        // 1. Carregar Prompt
        const promptPath = path.join(__dirname, 'prompts', 'oportunity-detail.md');
        if (!fs.existsSync(promptPath)) {
            throw new BadRequestException('Prompt de detalhamento de oportunidade não encontrado.');
        }
        let systemPrompt = fs.readFileSync(promptPath, 'utf-8');

        // 2. Substituir Variaveis do Prompt
        const companyName = "Empresa Consolidada"; // Pode vir do report se tiver companyName, aqui uso fallback
        const techStack = "Desconhecido"; // Default
        const mainSystems = "Sistemas atuais do cliente";

        systemPrompt = systemPrompt.replace('{{COMPANY_NAME}}', companyName)
                                   .replace('{{TECH_STACK}}', techStack)
                                   .replace('{{MAIN_SYSTEMS}}', mainSystems)
                                   .replace('{{OPPORTUNITY_JSON}}', JSON.stringify(opportunity, null, 2))
                                   .replace('{{PAINS_JSON}}', JSON.stringify(pains, null, 2))
                                   .replace('{{FRICTIONS_JSON}}', '[]'); // Frictions não temos no consolidado diretamente ainda, passamos vazio ou os brutos

        // 3. Chamada OpenAI
        let apiKey = await this.configService.getValue('ai_assessment', 'openai_api_key');
        if (!apiKey) apiKey = await this.configService.getValue('kanban', 'openai_api_key');
        if (!apiKey) apiKey = process.env.OPENAI_API_KEY;

        if (!apiKey) {
            throw new BadRequestException('Chave da API da OpenAI não configurada.');
        }

        try {
            const response = await axios.post(
                'https://api.openai.com/v1/chat/completions',
                {
                    model: 'gpt-4o', // Model de ponta p/ raciocínio JSON
                    response_format: { type: "json_object" },
                    messages: [
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: 'Inicie a análise e retorne estritamente o JSON com o detalhamento tático da oportunidade.' }
                    ],
                    temperature: 0.2, // Baixa variação para garantir precisão do JSON
                },
                {
                    headers: {
                        'Authorization': `Bearer ${apiKey}`,
                        'Content-Type': 'application/json',
                    },
                    timeout: 120000 // 2 minutos para processar
                }
            );

            const jsonResponse = response.data.choices[0].message.content;
            const parsedData = JSON.parse(jsonResponse);

            // 4. Salvar no Banco
            // Deletar detalhe anterior se houver
            await this.detailRepository.delete({ consolidated_opportunity_id: opportunity.id });

            const detail = this.detailRepository.create({
                consolidated_opportunity_id: opportunity.id,
                problem_solved: parsedData.overview?.problem_solved,
                how_it_works: parsedData.overview?.how_it_works,
                core_value: parsedData.overview?.core_value,
                mvp_description: parsedData.overview?.mvp_description,
                solution_flow: parsedData.solution_flow,
                modules: parsedData.modules,
                prerequisites: parsedData.prerequisites,
                risks: parsedData.risks,
                estimate_mvp_weeks: parsedData.estimate?.mvp_weeks || 0,
                estimate_total_weeks: parsedData.estimate?.total_weeks || 0,
                required_profiles: parsedData.estimate?.required_profiles,
                development_cost_range: parsedData.estimate?.development_cost_range,
                roi_12_months_percent: parsedData.estimate?.return?.roi_12_months_percent || 0,
                payback_months: parsedData.estimate?.return?.payback_months || 0,
                estimate_technical_complexity: parsedData.estimate?.technical_complexity,
                estimate_justification: parsedData.estimate?.estimate_justification,
                stage_gate: parsedData.stage_gate,
                next_steps: parsedData.next_steps,
                annual_financial_gain_brl_note: parsedData.estimate?.return?.annual_financial_gain_brl_note
            });

            const savedDetail = await this.detailRepository.save(detail);

            this.logger.log(`Detalhamento Tático salvo com sucesso para a Oportunidade: ${opportunityId}`);
            return savedDetail;

        } catch (error) {
            this.logger.error('Erro na requisição OpenAI para Detalhe Tático', error.response?.data || error.message);
            throw new BadRequestException('Falha ao processar o Detalhamento na IA.');
        }
    }
}
