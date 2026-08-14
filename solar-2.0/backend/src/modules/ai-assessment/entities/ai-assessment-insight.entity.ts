import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { AiAssessmentInterview } from './ai-assessment-interview.entity';

@Entity('ai_assessment_insights')
export class AiAssessmentInsight extends BaseEntity {
    @Column()
    interview_id: string;

    @ManyToOne(() => AiAssessmentInterview, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'interview_id' })
    interview: AiAssessmentInterview;

    @Column()
    insight_type: string; // 'gargalo_critico', 'quick_win', etc.

    @Column({ type: 'text' })
    description: string;

    @Column({ type: 'int', default: 0 })
    criticality: number;
}
