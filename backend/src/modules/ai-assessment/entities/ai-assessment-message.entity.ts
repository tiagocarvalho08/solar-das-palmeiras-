import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { AiAssessmentParticipant } from './ai-assessment-participant.entity';

@Entity('ai_assessment_messages')
export class AiAssessmentMessage extends BaseEntity {
    @Column()
    role: string; // 'system', 'user', 'ai'

    @Column({ type: 'text' })
    content: string; // JSON stringified or raw text

    @ManyToOne(() => AiAssessmentParticipant, (participant) => participant.messages, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'participant_id' })
    participant: AiAssessmentParticipant;

    @Column({ name: 'participant_id' })
    participantId: string;
}
