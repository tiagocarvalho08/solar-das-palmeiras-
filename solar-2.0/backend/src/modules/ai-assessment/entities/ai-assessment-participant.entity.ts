import { Entity, Column, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { AiAssessmentMessage } from './ai-assessment-message.entity';

@Entity('ai_assessment_participants')
export class AiAssessmentParticipant extends BaseEntity {
    @Column()
    name: string;

    @Column()
    email: string;

    @Column({ nullable: true })
    phone?: string;

    @Column({ nullable: true })
    department?: string;

    @Column({ nullable: true })
    role?: string;

    @Column({ nullable: true })
    tags?: string; // Delimited by comma

    @Column({ unique: true, nullable: true })
    token?: string; // UUID for public access

    @OneToMany(() => AiAssessmentMessage, (message) => message.participant)
    messages: AiAssessmentMessage[];
}
