import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { AiAssessmentInterview } from './ai-assessment-interview.entity';

@Entity('ai_assessment_processes')
export class AiAssessmentProcess extends BaseEntity {
    @Column()
    interview_id: string;

    @ManyToOne(() => AiAssessmentInterview, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'interview_id' })
    interview: AiAssessmentInterview;

    @Column()
    process_name: string;

    @Column({ type: 'text', nullable: true })
    description: string;

    @Column({ default: 'daily' })
    frequency: string;

    @Column({ type: 'int', default: 0 })
    estimated_time_min: number;

    @Column({ type: 'int', default: 0 })
    criticality: number;

    @Column({ default: true })
    is_manual: boolean;

    @Column({ default: false })
    depends_on_other_system: boolean;

    @Column({ type: 'int', default: 0 })
    systems_count: number;
}
