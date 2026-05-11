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

    @Column({ type: 'int', default: 0 })
    current_ai_usage: number;

    @Column({ type: 'int', default: 0 })
    structured_data: number;

    @Column({ type: 'int', default: 0 })
    systems_integration: number;

    @Column({ type: 'int', default: 0 })
    process_standardization: number;

    @Column({ type: 'int', default: 0 })
    cultural_openness: number;

    @Column({ type: 'int', default: 0 })
    governance: number;

    @Column({ type: 'int', default: 0 })
    existing_automation: number;
}
