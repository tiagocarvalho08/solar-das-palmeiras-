import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { AiAssessmentInterview } from './ai-assessment-interview.entity';

@Entity('ai_assessment_pains')
export class AiAssessmentPain extends BaseEntity {
    @Column()
    interview_id: string;

    @ManyToOne(() => AiAssessmentInterview, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'interview_id' })
    interview: AiAssessmentInterview;

    @Column({ nullable: true })
    process_id: string;

    @Column()
    category: string; // 'retrabalho', 'atividade_manual', etc.

    @Column({ type: 'text' })
    description: string;

    @Column({ type: 'int', default: 0 })
    impact: number;

    @Column({ type: 'int', default: 0 })
    frequency: number;

    @Column({ type: 'float', default: 0 })
    lost_time_hours_month: number;

    @Column({ nullable: true })
    detected_emotion: string;

    @Column({ type: 'text', nullable: true })
    suspected_root_cause: string;

    @Column({ default: false })
    involves_other_areas: boolean;

    @Column({ nullable: true })
    canonical_pain_id: string;

    @Column({ type: 'text', nullable: true })
    evidence_quote: string;
}
