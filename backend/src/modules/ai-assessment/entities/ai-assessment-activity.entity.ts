import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { AiAssessmentInterview } from './ai-assessment-interview.entity';

@Entity('ai_assessment_activities')
export class AiAssessmentActivity extends BaseEntity {
    @Column()
    interview_id: string;

    @ManyToOne(() => AiAssessmentInterview, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'interview_id' })
    interview: AiAssessmentInterview;

    @Column({ type: 'text' })
    description: string;

    @Column({ type: 'float', default: 0 })
    frequency_per_day: number;

    @Column({ type: 'int', default: 0 })
    average_time_min: number;

    @Column({ default: false })
    involves_typing: boolean;

    @Column({ default: false })
    involves_copy_paste: boolean;

    @Column({ default: false })
    involves_manual_reading: boolean;
}
