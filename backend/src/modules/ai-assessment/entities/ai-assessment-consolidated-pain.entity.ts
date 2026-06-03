import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { AiAssessmentConsolidatedReport } from './ai-assessment-consolidated-report.entity';

@Entity('ai_assessment_consolidated_pains')
export class AiAssessmentConsolidatedPain extends BaseEntity {
    @Column()
    report_id: string;

    @ManyToOne(() => AiAssessmentConsolidatedReport, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'report_id' })
    report: AiAssessmentConsolidatedReport;

    @Column()
    title: string;

    @Column({ type: 'text' })
    description: string;

    @Column({ nullable: true })
    category: string;

    @Column({ nullable: true })
    severity: string;

    @Column({ nullable: true })
    operational_frequency: string;

    @Column({ type: 'float', default: 0 })
    consolidated_lost_hours_month: number;

    @Column({ type: 'float', default: 0 })
    estimated_monthly_cost_brl: number;

    @Column({ nullable: true })
    predominant_emotion: string;

    @Column({ type: 'text', nullable: true })
    consolidated_root_cause: string;

    @Column({ nullable: true })
    canonical_pain_id: string;
}
