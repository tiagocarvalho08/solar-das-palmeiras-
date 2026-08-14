import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';

import { AiAssessmentInterview } from './entities/ai-assessment-interview.entity';
import { AiAssessmentAiOpportunity } from './entities/ai-assessment-opportunity.entity';
import { AiAssessmentPain } from './entities/ai-assessment-pain.entity';
import { AiAssessmentConsolidatedOpportunity } from './entities/ai-assessment-consolidated-opportunity.entity';
import { AiAssessmentOpportunityDetail } from './entities/ai-assessment-opportunity-detail.entity';
import { AiAssessmentAreaFriction } from './entities/ai-assessment-friction.entity';
import { AiAssessmentMaturity } from './entities/ai-assessment-maturity.entity';
import { AiAssessmentProcess } from './entities/ai-assessment-process.entity';
import { AiAssessmentParticipant } from './entities/ai-assessment-participant.entity';
import { AiAssessmentMessage } from './entities/ai-assessment-message.entity';

import { DashboardDataDto, DashboardKpisDto, OpportunityMatrixItemDto, AreaFrictionDto, MaturityDimensionDto } from './dto/dashboard-data.dto';
import { ConfigurationService } from '../configuration/configuration.service';

/**
 * Pesos das dimensões de maturidade conforme modelo integrado
 * McKinsey/Gartner/Deloitte (§1.8 da documentação de frameworks)
 */
const MATURITY_DIMENSIONS = [
    { field: 'strategy_leadership', label: 'Estratégia & Liderança', weight: 0.20 },
    { field: 'data_readiness', label: 'Dados', weight: 0.20 },
    { field: 'technology_platform', label: 'Tecnologia & Plataforma', weight: 0.15 },
    { field: 'people_culture', label: 'Pessoas & Cultura', weight: 0.15 },
    { field: 'processes_operations', label: 'Processos & Operações', weight: 0.10 },
    { field: 'governance_responsible_ai', label: 'Governança & IA Responsável', weight: 0.10 },
    { field: 'use_case_portfolio', label: 'Portfólio & Valor Capturado', weight: 0.10 },
];

/**
 * Estágios de maturidade Gartner (§1.5)
 */
function getMaturityStage(score: number): string {
    if (score >= 80) return 'Transformational';
    if (score >= 60) return 'Systemic';
    if (score >= 40) return 'Operational';
    if (score >= 20) return 'Active';
    return 'Awareness';
}

/**
 * Classifica oportunidade em quadrante da Matriz Impacto × Viabilidade (§5.1)
 */
function classifyQuadrant(impact: number, complexity: number): string {
    if (impact >= 3 && complexity <= 3) return 'quick_win';
    if (impact >= 3 && complexity > 3) return 'aposta_estrategica';
    if (impact < 3 && complexity <= 3) return 'incremental';
    return 'baixa_prioridade';
}

@Injectable()
export class AiAssessmentAnalyticsService {
    private readonly logger = new Logger(AiAssessmentAnalyticsService.name);

    constructor(
        @InjectRepository(AiAssessmentInterview)
        private readonly interviewRepository: Repository<AiAssessmentInterview>,
        @InjectRepository(AiAssessmentAiOpportunity)
        private readonly opportunityRepository: Repository<AiAssessmentAiOpportunity>,
        @InjectRepository(AiAssessmentConsolidatedOpportunity)
        private readonly consolidatedOpportunityRepository: Repository<AiAssessmentConsolidatedOpportunity>,
        @InjectRepository(AiAssessmentOpportunityDetail)
        private readonly opportunityDetailRepository: Repository<AiAssessmentOpportunityDetail>,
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

    private cachedManuals: { kpi: string, frameworks: string } | null = null;

    private async getManuals(): Promise<{ kpi: string, frameworks: string }> {
        if (this.cachedManuals) return this.cachedManuals;

        const loadFile = (fileName: string) => {
            try {
                const p = path.join(process.cwd(), 'dist', 'modules', 'ai-assessment', 'prompts', fileName);
                const fallback = path.join(__dirname, 'prompts', fileName);
                const finalPath = fs.existsSync(p) ? p : fallback;
                return fs.readFileSync(finalPath, 'utf-8');
            } catch (e) {
                this.logger.error(`Erro ao carregar ${fileName}`, e.message);
                return '';
            }
        };

        this.cachedManuals = {
            kpi: loadFile('kpi-manual.md'),
            frameworks: loadFile('ai-maturity-frameworks.md')
        };

        return this.cachedManuals;
    }

    async getDashboardData(): Promise<DashboardDataDto> {
        this.logger.log('Gerando dados analíticos para o Dashboard Executivo v2');

        const [interviews, count] = await this.interviewRepository.findAndCount({
            where: { status: 'analyzed' }
        });

        const kpis = await this.calculateKpis(count);

        // Fetch display settings first so they apply even when dashboard is empty
        const showMaturityVal = await this.configService.getValue('ai_assessment', 'show_maturity_in_ia');
        const showJourneysVal = await this.configService.getValue('ai_assessment', 'show_journeys_in_ia');
        
        const showKpiInterviews = await this.configService.getValue('ai_assessment', 'show_kpi_interviews');
        const showKpiAreas = await this.configService.getValue('ai_assessment', 'show_kpi_areas');
        const showKpiPains = await this.configService.getValue('ai_assessment', 'show_kpi_pains');
        const showKpiOpportunities = await this.configService.getValue('ai_assessment', 'show_kpi_opportunities');
        const showKpiQuickWins = await this.configService.getValue('ai_assessment', 'show_kpi_quick_wins');
        const showKpiRoi = await this.configService.getValue('ai_assessment', 'show_kpi_roi');
        const showKpiHoursSaved = await this.configService.getValue('ai_assessment', 'show_kpi_hours_saved');
        const showFinancialNumbers = await this.configService.getValue('ai_assessment', 'show_financial_numbers');

        const displaySettings = {
            showMaturity: showMaturityVal === 'true',
            showJourneys: showJourneysVal !== 'false',
            showKpiInterviews: showKpiInterviews !== 'false',
            showKpiAreas: showKpiAreas !== 'false',
            showKpiPains: showKpiPains !== 'false',
            showKpiOpportunities: showKpiOpportunities !== 'false',
            showKpiQuickWins: showKpiQuickWins !== 'false',
            showKpiRoi: showKpiRoi !== 'false',
            showKpiHoursSaved: showKpiHoursSaved !== 'false',
            showFinancialNumbers: showFinancialNumbers !== 'false'
        };

        if (count === 0) {
            const empty = this.getEmptyDashboard();
            empty.kpis = kpis;
            Object.assign(empty, displaySettings);
            return empty;
        }

        const matrix = await this.generateOpportunityMatrix();
        const friction = await this.generateFrictionMap();
        const maturity = await this.generateMaturityDimensions();
        const journeys = await this.synthesizeJourneys();

        return {
            kpis,
            matrix,
            friction,
            journeys,
            maturity,
            ...displaySettings
        };
    }

    async getAllCompletedInterviews() {
        return this.interviewRepository.find({
            where: [
                { status: 'analyzed' },
                { status: 'completed' }
            ]
        });
    }

    async getAuditInterviews(search?: string, page: number = 1, limit: number = 10) {
        const query = this.participantRepository.createQueryBuilder('participant')
            .leftJoinAndMapOne('participant.interview', AiAssessmentInterview, 'interview', 'interview.participant_id = participant.id');

        if (search) {
            query.where('(participant.name ILIKE :search OR participant.department ILIKE :search)', { search: `%${search}%` });
        }

        const [items, total] = await query
            .orderBy('participant.createdAt', 'DESC')
            .skip((page - 1) * limit)
            .take(limit)
            .getManyAndCount();

        return {
            items: items.map((p: any) => {
                const interview = p.interview;
                return {
                    id: p.id,
                    interviewId: interview?.id || p.id,
                    participantName: p.name || 'Anônimo',
                    area: p.department || 'N/A',
                    date: interview?.createdAt || p.createdAt,
                    role: p.role || 'N/A',
                    status: interview?.status || 'in_progress'
                };
            }),
            total,
            pages: Math.ceil(total / limit)
        };
    }

    async getAuditPains(search?: string, page: number = 1, limit: number = 10) {
        const query = this.painRepository.createQueryBuilder('pain')
            .leftJoinAndSelect('pain.interview', 'interview')
            .leftJoinAndSelect('interview.participant', 'participant');

        if (search) {
            query.where('(pain.description ILIKE :search OR pain.category ILIKE :search OR participant.name ILIKE :search OR participant.department ILIKE :search)', { search: `%${search}%` });
        }

        const [items, total] = await query
            .orderBy('pain.createdAt', 'DESC')
            .skip((page - 1) * limit)
            .take(limit)
            .getManyAndCount();

        return {
            items: items.map(p => ({
                id: p.id,
                category: p.category,
                description: p.description,
                impact: p.impact,
                frequency: p.frequency,
                lostTimeHoursMonth: p.lost_time_hours_month,
                detectedEmotion: p.detected_emotion || 'Neutra',
                suspectedRootCause: p.suspected_root_cause || 'Não identificada',
                canonicalPainId: p.canonical_pain_id,
                evidenceQuote: p.evidence_quote,
                involvesOtherAreas: p.involves_other_areas,
                participantName: p.interview?.participant?.name || 'Anônimo',
                area: p.interview?.participant?.department || 'N/A',
                role: p.interview?.participant?.role || 'N/A'
            })),
            total,
            pages: Math.ceil(total / limit)
        };
    }

    async getAuditOpportunities(search?: string, page: number = 1, limit: number = 10) {
        const query = this.opportunityRepository.createQueryBuilder('opp')
            .leftJoinAndSelect('opp.interview', 'interview')
            .leftJoinAndSelect('interview.participant', 'participant');

        if (search) {
            query.where('(opp.title ILIKE :search OR opp.description ILIKE :search OR opp.ai_type ILIKE :search OR participant.name ILIKE :search OR participant.department ILIKE :search)', { search: `%${search}%` });
        }

        const [items, total] = await query
            .orderBy('opp.createdAt', 'DESC')
            .skip((page - 1) * limit)
            .take(limit)
            .getManyAndCount();

        return {
            items: items.map(o => ({
                id: o.id,
                title: o.title,
                description: o.description,
                aiType: o.ai_type,
                estimatedImpact: o.estimated_impact,
                executionComplexity: o.execution_complexity,
                viability: o.viability,
                monthlyHoursSaving: o.monthly_hours_saving,
                estimatedFinancialGain: o.estimated_financial_gain,
                priority: o.priority,
                aiConfidence: o.ai_confidence,
                implementationRecommendation: o.implementation_recommendation || 'Sem recomendações registradas.',
                participantName: o.interview?.participant?.name || 'Anônimo',
                area: o.interview?.participant?.department || 'N/A',
                role: o.interview?.participant?.role || 'N/A'
            })),
            total,
            pages: Math.ceil(total / limit)
        };
    }

    async getInterviewMessages(id: string) {
        const interview = await this.interviewRepository.findOne({ where: { id } });
        const participantId = interview ? interview.participant_id : id;

        return this.messageRepository.find({
            where: { participantId },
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

        // Quick Wins: alto impacto (>=3) E baixa complexidade (<=3)
        const quickWins = await this.opportunityRepository.createQueryBuilder('o')
            .where('o.estimated_impact >= :minImpact', { minImpact: 3 })
            .andWhere('o.execution_complexity <= :maxComplexity', { maxComplexity: 3 })
            .getCount();

        // ROI total estimado (soma de estimated_financial_gain)
        const roiResult = await this.opportunityRepository.createQueryBuilder('o')
            .select('COALESCE(SUM(o.estimated_financial_gain), 0)', 'totalROI')
            .getRawOne();

        // Horas salvas total (soma de monthly_hours_saving)
        const hoursResult = await this.opportunityRepository.createQueryBuilder('o')
            .select('COALESCE(SUM(o.monthly_hours_saving), 0)', 'totalHours')
            .getRawOne();

        // Score ponderado de maturidade (média ponderada das 7 dimensões)
        const avgMaturityScore = parseFloat(stats.avgMaturity || 0);
        // Converter escala 0-10 para 0-100 (*10)
        const maturityPercent = Math.round(avgMaturityScore * 10);
        const maturityStage = getMaturityStage(maturityPercent);

        const totalStartedInterviews = await this.participantRepository.count();
        const totalCompletedInterviews = await this.interviewRepository.createQueryBuilder('interview')
            .where('interview.status IN (:...statuses)', { statuses: ['completed', 'analyzed'] })
            .getCount();

        return {
            totalInterviews: interviewCount,
            totalCompletedInterviews,
            totalStartedInterviews,
            totalAreas: areas.length,
            totalPains: painsCount,
            totalOpportunities: oppsCount,
            quickWins,
            averageMaturity: parseFloat(avgMaturityScore.toFixed(1)),
            averageFriction: parseFloat(parseFloat(stats.avgFriction || 0).toFixed(1)),
            estimatedTotalROI: parseFloat(parseFloat(roiResult.totalROI).toFixed(2)),
            estimatedHoursSaved: parseFloat(parseFloat(hoursResult.totalHours).toFixed(0)),
            maturityStage,
        };
    }

    private async generateOpportunityMatrix(): Promise<OpportunityMatrixItemDto[]> {
        // Tentar obter as consolidadas primeiro
        const consolidatedOpps = await this.consolidatedOpportunityRepository.find({
            take: 50,
            order: { impact_score: 'DESC' }
        });

        if (consolidatedOpps.length > 0) {
            const details = await this.opportunityDetailRepository.find({
                where: consolidatedOpps.map(o => ({ consolidated_opportunity_id: o.id }))
            });

            return consolidatedOpps.map(o => {
                const detail = details.find(d => d.consolidated_opportunity_id === o.id);
                const quadrant = o.matrix_quadrant || classifyQuadrant(o.impact_score, o.complexity_score);
                return {
                    id: o.id,
                    title: o.title,
                    area: 'Consolidado',
                    potentialReturn: o.impact_score,
                    complexity: o.complexity_score,
                    impact: o.impact_level || 'MEDIUM',
                    quadrant,
                    details: detail ? {
                        problem_solved: detail.problem_solved,
                        how_it_works: detail.how_it_works,
                        core_value: detail.core_value,
                        mvp_description: detail.mvp_description,
                        solution_flow: detail.solution_flow,
                        modules: detail.modules,
                        prerequisites: detail.prerequisites,
                        risks: detail.risks,
                        estimate_mvp_weeks: detail.estimate_mvp_weeks,
                        estimate_total_weeks: detail.estimate_total_weeks,
                        required_profiles: detail.required_profiles,
                        development_cost_range: detail.development_cost_range,
                        roi_12_months_percent: detail.roi_12_months_percent,
                        payback_months: detail.payback_months,
                        estimate_technical_complexity: detail.estimate_technical_complexity,
                        estimate_justification: detail.estimate_justification,
                        stage_gate: detail.stage_gate,
                        next_steps: detail.next_steps
                    } : undefined,
                    isConsolidated: true
                };
            });
        }

        // Fallback: usar as raw se não houver consolidado
        const opps = await this.opportunityRepository.find({
            relations: ['interview'],
            take: 50
        });

        return opps.map(o => {
            const quadrant = classifyQuadrant(o.estimated_impact, o.execution_complexity);
            return {
                id: o.id,
                title: o.title,
                area: o.interview?.department || 'N/A',
                potentialReturn: o.estimated_impact,
                complexity: o.execution_complexity,
                impact: o.priority === 'alta' ? 'HIGH' : o.priority === 'media' ? 'MEDIUM' : 'LOW',
                quadrant,
                isConsolidated: false
            };
        });
    }

    private async generateFrictionMap(): Promise<AreaFrictionDto[]> {
        const frictions = await this.frictionRepository.createQueryBuilder('f')
            .select('f.origin_area', 'sourceArea')
            .addSelect('f.dependent_area', 'targetArea')
            .addSelect('AVG(f.operational_impact)', 'intensity')
            .addSelect('MAX(f.dependency_reason)', 'description')
            .groupBy('f.origin_area')
            .addGroupBy('f.dependent_area')
            .getRawMany();

        return frictions.map(f => ({
            sourceArea: f.sourceArea,
            targetArea: f.targetArea,
            intensity: parseFloat(f.intensity),
            level: f.intensity > 7 ? 'CRITICAL' : f.intensity > 5 ? 'HIGH' : f.intensity > 3 ? 'MEDIUM' : 'LOW',
            description: f.description
        }));
    }

    private async generateMaturityDimensions(): Promise<MaturityDimensionDto[]> {
        const results: MaturityDimensionDto[] = [];

        for (const dim of MATURITY_DIMENSIONS) {
            const stats = await this.maturityRepository.createQueryBuilder('m')
                .select(`AVG(m.${dim.field})`, 'avg')
                .getRawOne();

            // Escala 0-10 → 0-100 (multiplicar por 10, não 20)
            const rawAvg = parseFloat(stats.avg || 0);
            results.push({
                dimension: dim.label,
                score: Math.round(rawAvg * 10),
                weight: dim.weight,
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
                const promptPath = path.join(process.cwd(), 'dist', 'modules', 'ai-assessment', 'prompts', 'strategic-prompt.md');
                const fallbackPath = path.join(__dirname, 'prompts', 'strategic-prompt.md');
                const finalPath = fs.existsSync(promptPath) ? promptPath : fallbackPath;
                strategicPrompt = fs.readFileSync(finalPath, 'utf-8');
            } catch (e) {
                this.logger.error('Erro ao ler strategic-prompt.md', e.message);
                strategicPrompt = 'Você é um Consultor Estratégico de IA. Analise os dados do dashboard: {{dashboardData}}';
            }
        }

        const manuals = await this.getManuals();
        
        let systemPrompt = strategicPrompt
            .replace('{{dashboardData}}', JSON.stringify(dashboardData, null, 2))
            .replace('{{kpiManual}}', manuals.kpi)
            .replace('{{frameworksManual}}', manuals.frameworks);

        // Se o prompt original não tinha os placeholders, vamos anexar no início para garantir o contexto
        if (!strategicPrompt.includes('{{kpiManual}}')) {
            systemPrompt = `# MANUAIS DE REFERÊNCIA\n\n${manuals.kpi}\n\n${manuals.frameworks}\n\n${systemPrompt}`;
        }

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
            kpis: {
                totalInterviews: 0,
                totalCompletedInterviews: 0,
                totalStartedInterviews: 0,
                totalAreas: 0,
                totalPains: 0,
                totalOpportunities: 0,
                quickWins: 0,
                averageMaturity: 0,
                averageFriction: 0,
                estimatedTotalROI: 0,
                estimatedHoursSaved: 0,
                maturityStage: 'Awareness',
            },
            matrix: [],
            friction: [],
            maturity: [],
            journeys: [],
            showMaturity: false
        };
    }
}
