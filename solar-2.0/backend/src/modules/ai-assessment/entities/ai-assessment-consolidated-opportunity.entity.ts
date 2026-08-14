import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { AiAssessmentConsolidatedReport } from './ai-assessment-consolidated-report.entity';

@Entity('ai_assessment_consolidated_opportunities')
export class AiAssessmentConsolidatedOpportunity extends BaseEntity {
    @Column()
    report_id: string;

    @ManyToOne(() => AiAssessmentConsolidatedReport, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'report_id' })
    report: AiAssessmentConsolidatedReport;

    @Column()
    title: string;

    @Column({ type: 'text' })
    short_description: string;

    @Column({ nullable: true })
    ai_type: string;

    @Column({ nullable: true })
    impact_level: string;

    @Column({ type: 'float', default: 0 })
    impact_score: number;

    @Column({ type: 'float', default: 0 })
    complexity_score: number;

    @Column({ type: 'float', default: 0 })
    viability_score: number;

    @Column({ nullable: true })
    matrix_quadrant: string;

    @Column({ type: 'int', default: 0 })
    priority_order: number;

    @Column({ type: 'float', default: 0 })
    monthly_hours_saving: number;

    @Column({ type: 'float', default: 0 })
    annual_financial_gain_brl: number;

    @Column({ type: 'float', default: 0 })
    avg_ai_confidence: number;
}
