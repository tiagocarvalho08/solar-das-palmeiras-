import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { AiAssessmentInterview } from './ai-assessment-interview.entity';

@Entity('ai_assessment_systems')
export class AiAssessmentSystem extends BaseEntity {
    @Column()
    interview_id: string;

    @ManyToOne(() => AiAssessmentInterview, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'interview_id' })
    interview: AiAssessmentInterview;

    @Column()
    system_name: string;

    @Column({ default: 'erp' })
    system_type: string;

    @Column({ type: 'text', nullable: true })
    reported_problem: string;

    @Column({ default: false })
    needs_data_copy: boolean;

    @Column({ type: 'int', default: 0 })
    perceived_quality: number;
}
