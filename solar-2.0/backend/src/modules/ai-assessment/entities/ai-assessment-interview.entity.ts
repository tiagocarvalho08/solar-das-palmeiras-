import { Entity, Column, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { AiAssessmentParticipant } from './ai-assessment-participant.entity';

@Entity('ai_assessment_interviews')
export class AiAssessmentInterview extends BaseEntity {
    @Column()
    participant_id: string;

    @ManyToOne(() => AiAssessmentParticipant)
    @JoinColumn({ name: 'participant_id' })
    participant: AiAssessmentParticipant;

    @Column({ nullable: true })
    company_id: string;

    @Column({ nullable: true })
    interviewee_name: string;

    @Column({ nullable: true })
    role: string;

    @Column({ nullable: true })
    department: string;

    @Column({ type: 'int', default: 0 })
    interview_duration_min: number;

    @Column({ type: 'timestamp', nullable: true })
    started_at: Date;

    @Column({ type: 'timestamp', nullable: true })
    finished_at: Date;

    @Column({ default: 'in_progress' })
    status: string; // 'in_progress', 'completed', 'analyzed'

    @Column({ type: 'text', nullable: true })
    executive_summary: string;

    @Column({ nullable: true })
    general_sentiment: string;

    @Column({ type: 'float', default: 0 })
    overload_index: number;

    @Column({ type: 'float', default: 0 })
    rework_index: number;

    @Column({ type: 'float', default: 0 })
    dependency_index: number;

    @Column({ type: 'float', default: 0 })
    ai_maturity_index: number;
}
