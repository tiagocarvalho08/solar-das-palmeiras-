import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { AiAssessmentInterview } from './ai-assessment-interview.entity';

@Entity('ai_assessment_opportunities')
export class AiAssessmentAiOpportunity extends BaseEntity {
    @Column()
    interview_id: string;

    @ManyToOne(() => AiAssessmentInterview, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'interview_id' })
    interview: AiAssessmentInterview;

    @Column()
    title: string;

    @Column({ type: 'text' })
    description: string;

    @Column({ default: 'assistente_operacional' })
    ai_type: string;

    @Column({ nullable: true })
    related_pain_id: string;

    @Column({ type: 'int', default: 0 })
    estimated_impact: number;

    @Column({ type: 'int', default: 0 })
    execution_complexity: number;

    @Column({ type: 'int', default: 0 })
    viability: number;

    @Column({ type: 'float', default: 0 })
    monthly_hours_saving: number;

    @Column({ type: 'float', default: 0 })
    estimated_financial_gain: number;

    @Column({ default: 'media' })
    priority: string; // 'baixa', 'media', 'alta'

    @Column({ type: 'float', default: 0 })
    ai_confidence: number;

    @Column({ type: 'text', nullable: true })
    implementation_recommendation: string;
}
