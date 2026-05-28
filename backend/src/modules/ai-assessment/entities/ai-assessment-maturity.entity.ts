import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { AiAssessmentInterview } from './ai-assessment-interview.entity';

@Entity('ai_assessment_maturity')
export class AiAssessmentMaturity extends BaseEntity {
    @Column()
    interview_id: string;

    @ManyToOne(() => AiAssessmentInterview, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'interview_id' })
    interview: AiAssessmentInterview;

    // --- 7 Dimensões de Maturidade (Modelo Integrado McKinsey/Gartner/Deloitte) ---

    /** Visão de IA, sponsorship C-level, alinhamento com objetivos, ROI tracking (Peso: 20%) */
    @Column({ type: 'float', default: 0 })
    strategy_leadership: number;

    /** Qualidade, disponibilidade, arquitetura, governança de dados, data products (Peso: 20%) */
    @Column({ type: 'float', default: 0 })
    data_readiness: number;

    /** Cloud, MLOps/LLMOps, APIs, segurança, plataforma de IA reutilizável (Peso: 15%) */
    @Column({ type: 'float', default: 0 })
    technology_platform: number;

    /** Talento técnico, AI literacy, change management, pods/squads (Peso: 15%) */
    @Column({ type: 'float', default: 0 })
    people_culture: number;

    /** Redesenho end-to-end, assetização, scaling de pilotos, value tracking (Peso: 10%) */
    @Column({ type: 'float', default: 0 })
    processes_operations: number;

    /** Políticas, accountability, riscos, LGPD, explicabilidade, shadow AI (Peso: 10%) */
    @Column({ type: 'float', default: 0 })
    governance_responsible_ai: number;

    /** Nº de use cases em produção, maturidade, % receita/operação impactada (Peso: 10%) */
    @Column({ type: 'float', default: 0 })
    use_case_portfolio: number;
}
