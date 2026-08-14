import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { Lead } from './lead.entity';

export enum InteractionType {
    WA_SENT = 'WA_SENT',
    WA_RECEIVED = 'WA_RECEIVED',
    EMAIL_SENT = 'EMAIL_SENT',
    EMAIL_RECEIVED = 'EMAIL_RECEIVED',
    NOTE = 'NOTE',
    CALL = 'CALL',
    MEETING = 'MEETING',
    NEGOTIATION = 'NEGOTIATION',
    WON = 'WON',
    CAMPAIGN_STEP = 'CAMPAIGN_STEP',
    MEETING_MINUTES = 'MEETING_MINUTES',
    TASK = 'TASK',
}

@Entity('salespilot_interactions')
export class Interaction extends BaseEntity {
    @ManyToOne(() => Lead, (lead) => lead.interactions, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'lead_id' })
    lead: Lead;

    @Column({ name: 'lead_id' })
    leadId: string;

    @Column({
        type: 'varchar'
    })
    type: InteractionType;

    @Column({ type: 'text', nullable: true })
    content?: string;

    @Column({ type: 'text', nullable: true })
    metadata?: string; // Stringified JSON for extra data

    @Column({ name: 'ocr_text', type: 'text', nullable: true })
    ocrText?: string;
}
