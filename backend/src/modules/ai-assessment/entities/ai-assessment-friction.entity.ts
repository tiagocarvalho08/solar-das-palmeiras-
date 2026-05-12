import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { AiAssessmentInterview } from './ai-assessment-interview.entity';

@Entity('ai_assessment_frictions')
export class AiAssessmentAreaFriction extends BaseEntity {
    @Column()
    interview_id: string;

    @ManyToOne(() => AiAssessmentInterview, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'interview_id' })
    interview: AiAssessmentInterview;

    @Column()
    origin_area: string;

    @Column()
    dependent_area: string;

    @Column({ type: 'text' })
    dependency_reason: string;

    @Column({ nullable: true })
    frequency: string;

    @Column({ type: 'int', default: 0 })
    operational_impact: number;

    @Column({ default: false })
    generates_queue: boolean;

    @Column({ default: false })
    generates_rework: boolean;
}
