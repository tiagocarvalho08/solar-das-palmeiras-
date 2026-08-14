import { Entity, Column, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { AiAssessmentConsolidatedPain } from './ai-assessment-consolidated-pain.entity';
import { AiAssessmentConsolidatedOpportunity } from './ai-assessment-consolidated-opportunity.entity';

@Entity('ai_assessment_consolidated_reports')
export class AiAssessmentConsolidatedReport extends BaseEntity {
    @Column()
    company_id: string;

    @Column({ type: 'timestamp' })
    assessment_date: Date;

    @Column({ nullable: true })
    overall_level: string;

    @Column({ type: 'float', default: 0 })
    overall_score: number;

    @Column({ type: 'float', default: 0 })
    avg_overload: number;

    @Column({ type: 'float', default: 0 })
    avg_rework: number;

    @Column({ type: 'float', default: 0 })
    avg_dependency: number;

    @Column({ type: 'float', default: 0 })
    total_lost_hours_month: number;

    @Column({ type: 'float', default: 0 })
    monthly_inefficiency_cost_brl: number;

    @Column({ type: 'text', nullable: true })
    executive_summary_central_problem: string;

    @Column({ type: 'float', default: 0 })
    value_at_risk_inaction_year_brl: number;

    @Column({ type: 'text', nullable: true })
    biggest_risk_of_inaction: string;

    @OneToMany(() => AiAssessmentConsolidatedPain, pain => pain.report)
    pains: AiAssessmentConsolidatedPain[];

    @OneToMany(() => AiAssessmentConsolidatedOpportunity, opp => opp.report)
    opportunities: AiAssessmentConsolidatedOpportunity[];
}
