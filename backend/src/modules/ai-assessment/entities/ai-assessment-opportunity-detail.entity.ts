import { Entity, Column, OneToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { AiAssessmentConsolidatedOpportunity } from './ai-assessment-consolidated-opportunity.entity';

@Entity('ai_assessment_opportunity_details')
export class AiAssessmentOpportunityDetail extends BaseEntity {
    @Column()
    consolidated_opportunity_id: string;

    @OneToOne(() => AiAssessmentConsolidatedOpportunity, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'consolidated_opportunity_id' })
    consolidated_opportunity: AiAssessmentConsolidatedOpportunity;

    @Column({ type: 'text', nullable: true })
    problem_solved: string;

    @Column({ type: 'text', nullable: true })
    how_it_works: string;

    @Column({ type: 'text', nullable: true })
    core_value: string;

    @Column({ type: 'text', nullable: true })
    mvp_description: string;

    @Column({ type: 'json', nullable: true })
    solution_flow: any;

    @Column({ type: 'json', nullable: true })
    modules: any;

    @Column({ type: 'json', nullable: true })
    prerequisites: any;

    @Column({ type: 'json', nullable: true })
    risks: any;

    @Column({ type: 'int', default: 0 })
    estimate_mvp_weeks: number;

    @Column({ type: 'int', default: 0 })
    estimate_total_weeks: number;

    @Column({ type: 'json', nullable: true })
    required_profiles: any;

    @Column({ type: 'json', nullable: true })
    development_cost_range: any;

    @Column({ type: 'float', default: 0 })
    roi_12_months_percent: number;

    @Column({ type: 'int', default: 0 })
    payback_months: number;

    @Column({ nullable: true })
    estimate_technical_complexity: string;

    @Column({ type: 'text', nullable: true })
    estimate_justification: string;

    @Column({ type: 'json', nullable: true })
    stage_gate: any;

    @Column({ type: 'json', nullable: true })
    next_steps: any;

    @Column({ type: 'text', nullable: true })
    annual_financial_gain_brl_note: string;
}
