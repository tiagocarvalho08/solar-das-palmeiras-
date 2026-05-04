import { Entity, Column, PrimaryGeneratedColumn, ManyToOne, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { Lead } from './lead.entity';
import { Campaign } from './campaign.entity';

export enum LeadCampaignStatus {
    ACTIVE = 'ACTIVE',
    PAUSED = 'PAUSED',
    COMPLETED = 'COMPLETED',
    CANCELLED = 'CANCELLED'
}

@Entity('salespilot_lead_campaigns')
export class LeadCampaign {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column()
    leadId: string;

    @Column()
    campaignId: string;

    @ManyToOne(() => Lead)
    lead: Lead;

    @ManyToOne(() => Campaign)
    campaign: Campaign;

    @Column({ default: 1 })
    currentStepOrder: number;

    @Column({ type: 'timestamp', nullable: true })
    lastExecutedAt: Date;

    @Column({ type: 'timestamp', nullable: true })
    targetDate: Date;

    @Column({
        type: 'enum',
        enum: LeadCampaignStatus,
        default: LeadCampaignStatus.ACTIVE
    })
    status: LeadCampaignStatus;

    @CreateDateColumn()
    createdAt: Date;

    @UpdateDateColumn()
    updatedAt: Date;
}
