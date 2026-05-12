import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';

import { AiAssessmentInterview } from './entities/ai-assessment-interview.entity';
import { AiAssessmentAiOpportunity } from './entities/ai-assessment-opportunity.entity';
import { AiAssessmentPain } from './entities/ai-assessment-pain.entity';
import { AiAssessmentAreaFriction } from './entities/ai-assessment-friction.entity';
import { AiAssessmentMaturity } from './entities/ai-assessment-maturity.entity';
import { AiAssessmentProcess } from './entities/ai-assessment-process.entity';
import { AiAssessmentParticipant } from './entities/ai-assessment-participant.entity';
import { AiAssessmentMessage } from './entities/ai-assessment-message.entity';

import { DashboardDataDto, DashboardKpisDto, OpportunityMatrixItemDto, AreaFrictionDto, MaturityDimensionDto } from './dto/dashboard-data.dto';
import { ConfigurationService } from '../configuration/configuration.service';

@Injectable()
export class AiAssessmentAnalyticsService {
    private readonly logger = new Logger(AiAssessmentAnalyticsService.name);

    constructor(
        @InjectRepository(AiAssessmentInterview)
        private readonly interviewRepository: Repository<AiAssessmentInterview>,
        @InjectRepository(AiAssessmentAiOpportunity)
        private readonly opportunityRepository: Repository<AiAssessmentAiOpportunity>,
        @InjectRepository(AiAssessmentPain)
        private readonly painRepository: Repository<AiAssessmentPain>,
        @InjectRepository(AiAssessmentAreaFriction)
        private readonly frictionRepository: Repository<AiAssessmentAreaFriction>,
        @InjectRepository(AiAssessmentMaturity)
        private readonly maturityRepository: Repository<AiAssessmentMaturity>,
        @InjectRepository(AiAssessmentProcess)
        private readonly processRepository: Repository<AiAssessmentProcess>,
        @InjectRepository(AiAssessmentParticipant)
        private readonly participantRepository: Repository<AiAssessmentParticipant>,
        @InjectRepository(AiAssessmentMessage)
        private readonly messageRepository: Repository<AiAssessmentMessage>,
        private readonly configService: ConfigurationService,
    ) { }

    async getDashboardData(): Promise<DashboardDataDto> {
        this.logger.log('Gerando dados analíticos para o Dashboard Executivo');

        const [interviews, count] = await this.interviewRepository.findAndCount({
            where: { status: 'analyzed' }
        });

        if (count === 0) {
            return this.getEmptyDashboard();
        }

        const kpis = await this.calculateKpis(count);
        const matrix = await this.generateOpportunityMatrix();
        const friction = await this.generateFrictionMap();
        const maturity = await this.generateMaturityDimensions();
        const journeys = await this.synthesizeJourneys();

        return {
            kpis,
            matrix,
            friction,
            maturity,
            journeys
        };
    }

    async getAuditInterviews(search?: string, page: number = 1, limit: number = 10) {
        const query = this.interviewRepository.createQueryBuilder('interview')
            .leftJoinAndSelect('interview.participant', 'participant')
            .where('interview.status = :status', { status: 'analyzed' });

        if (search) {
            query.andWhere('(participant.name ILIKE :search OR participant.department ILIKE :search)', { search: `%${search}%` });
        }

        const [items, total] = await query
            .orderBy('interview.createdAt', 'DESC')
            .skip((page - 1) * limit)
            .take(limit)
            .getManyAndCount();

        return {
            items: items.map(i => ({
                id: i.participant_id, // Usando ID do participante para o link de resumo
                participantName: i.participant?.name || 'Anônimo',
                area: i.participant?.department || 'N/A',
                date: i.createdAt,
                role: i.participant?.role || 'N/A'
            })),
            total,
            pages: Math.ceil(total / limit)
        };
    }

    async getInterviewMessages(interviewId: string) {
        const interview = await this.interviewRepository.findOne({ where: { id: interviewId } });
        if (!interview) throw new Error('Entrevista não encontrada');

        return this.messageRepository.find({
            where: { participantId: interview.participant_id },
            order: { createdAt: 'ASC' }
        });
    }

    private async calculateKpis(interviewCount: number): Promise<DashboardKpisDto> {
        const stats = await this.interviewRepository.createQueryBuilder('interview')
            .select('AVG(interview.ai_maturity_index)', 'avgMaturity')
            .addSelect('AVG(interview.dependency_index)', 'avgFriction')
            .where('interview.status = :status', { status: 'analyzed' })
            .getRawOne();

        const areas = await this.participantRepository.createQueryBuilder('p')
            .select('DISTINCT(p.department)', 'dept')
            .getRawMany();

        const painsCount = await this.painRepository.count();
        const oppsCount = await this.opportunityRepository.count();
        const priorityOpps = await this.opportunityRepository.count({ where: { priority: 'alta' } });

        return {
            totalInterviews: interviewCount,
            totalAreas: areas.length,
            totalPains: painsCount,
            totalOpportunities: oppsCount,
            priorityOpportunities: priorityOpps,
            averageMaturity: parseFloat(stats.avgMaturity || 0).toFixed(1) as any,
            averageFriction: parseFloat(stats.avgFriction || 0).toFixed(1) as any,
        };
    }

    private async generateOpportunityMatrix(): Promise<OpportunityMatrixItemDto[]> {
        const opps = await this.opportunityRepository.find({
            relations: ['interview'],
            take: 50
        });

        return opps.map(o => ({
            id: o.id,
            title: o.title,
            area: o.interview?.department || 'N/A',
            potentialReturn: o.estimated_impact,
            complexity: o.execution_complexity,
            impact: o.priority === 'alta' ? 'HIGH' : o.priority === 'media' ? 'MEDIUM' : 'LOW'
        }));
    }

    private async generateFrictionMap(): Promise<AreaFrictionDto[]> {
        const frictions = await this.frictionRepository.createQueryBuilder('f')
            .select('f.origin_area', 'sourceArea')
            .addSelect('f.dependent_area', 'targetArea')
            .addSelect('AVG(f.operational_impact)', 'intensity')
            .groupBy('f.origin_area')
            .addGroupBy('f.dependent_area')
            .getRawMany();

        return frictions.map(f => ({
            sourceArea: f.sourceArea,
            targetArea: f.targetArea,
            intensity: parseFloat(f.intensity),
            level: f.intensity > 7 ? 'CRITICAL' : f.intensity > 5 ? 'HIGH' : f.intensity > 3 ? 'MEDIUM' : 'LOW'
        }));
    }

    private async generateMaturityDimensions(): Promise<MaturityDimensionDto[]> {
        const dimensions = [
            { field: 'structured_data', label: 'Dados Estruturados' },
            { field: 'systems_integration', label: 'Integração de Sistemas' },
            { field: 'process_standardization', label: 'Padronização' },
            { field: 'cultural_openness', label: 'Cultura e Abertura' }
        ];

        const results: MaturityDimensionDto[] = [];
        for (const dim of dimensions) {
            const stats = await this.maturityRepository.createQueryBuilder('m')
                .select(`AVG(m.${dim.field})`, 'avg')
                .getRawOne();
            
            results.push({
                dimension: dim.label,
                score: Math.round(parseFloat(stats.avg || 0) * 20) // Convert 0-5 to 0-100
            });
        }

        return results;
    }

    private async synthesizeJourneys() {
        // Busca os processos mais comuns mencionados
        const topProcesses = await this.processRepository.createQueryBuilder('p')
            .select('p.process_name', 'name')
            .addSelect('COUNT(*)', 'count')
            .groupBy('p.process_name')
            .orderBy('count', 'DESC')
            .limit(3)
            .getRawMany();

        const journeys: any[] = [];
        for (const proc of topProcesses) {
            const steps = await this.processRepository.find({
                where: { process_name: proc.name },
                take: 5
            });

            journeys.push({
                processName: proc.name,
                steps: steps.map(s => ({
                    stepName: s.process_name,
                    description: s.description,
                    painPoints: [],
                    hasAiPotential: true,
                    aiBenefit: 'Redução de carga manual'
                }))
            });
        }

        return journeys;
    }

    async getStrategicChatResponse(question: string, dashboardData: DashboardDataDto) {
        // Configuração OpenAI
        let apiKey = await this.configService.getValue('ai_assessment', 'openai_api_key');
        if (!apiKey) apiKey = await this.configService.getValue('kanban', 'openai_api_key');
        if (!apiKey) apiKey = process.env.OPENAI_API_KEY;

        const model = await this.configService.getValue('ai_assessment', 'openai_model') || 'gpt-4o';
        const baseUrl = await this.configService.getValue('ai_assessment', 'openai_base_url') || 'https://api.openai.com/v1';

        // Carregar prompt estratégico (Prioridade: Banco de Dados > Arquivo)
        let strategicPrompt = await this.configService.getValue('ai_assessment', 'openai_strategic_prompt');
        
        if (!strategicPrompt) {
            try {
                const promptPath = path.join(process.cwd(), 'dist', 'modules', 'ai-assessment', 'strategic-prompt.md');
                const fallbackPath = path.join(__dirname, 'strategic-prompt.md');
                const finalPath = fs.existsSync(promptPath) ? promptPath : fallbackPath;
                strategicPrompt = fs.readFileSync(finalPath, 'utf-8');
            } catch (e) {
                this.logger.error('Erro ao ler strategic-prompt.md', e.message);
                strategicPrompt = 'Você é um Consultor Estratégico de IA. Analise os dados do dashboard: {{dashboardData}}';
            }
        }

        const systemPrompt = strategicPrompt.replace('{{dashboardData}}', JSON.stringify(dashboardData, null, 2));

        try {
            const response = await axios.post(
                `${baseUrl}/chat/completions`,
                {
                    model,
                    messages: [
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: question }
                    ],
                    max_tokens: 800
                },
                { headers: { 'Authorization': `Bearer ${apiKey}` } }
            );

            return {
                answer: response.data.choices[0].message.content,
                timestamp: new Date()
            };
        } catch (error) {
            this.logger.error('Erro no Chat Estratégico', error.message);
            return {
                answer: "Desculpe, tive um problema ao processar sua análise estratégica. Por favor, tente novamente em instantes.",
                timestamp: new Date()
            };
        }
    }

    private getEmptyDashboard(): DashboardDataDto {
        return {
            kpis: { totalInterviews: 0, totalAreas: 0, totalPains: 0, totalOpportunities: 0, priorityOpportunities: 0, averageMaturity: 0, averageFriction: 0 },
            matrix: [],
            friction: [],
            maturity: [],
            journeys: []
        };
    }
}
