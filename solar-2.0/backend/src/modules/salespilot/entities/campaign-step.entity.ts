import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { Campaign } from './campaign.entity';

export enum CampaignChannel {
    WHATSAPP = 'WHATSAPP',
    EMAIL = 'EMAIL',
}

@Entity('salespilot_campaign_steps')
export class CampaignStep extends BaseEntity {
    @ManyToOne(() => Campaign, (campaign) => campaign.steps, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'campaign_id' })
    campaign: Campaign;

    @Column({ name: 'campaign_id' })
    campaignId: string;

    @Column({ name: 'step_order' })
    order: number;

    @Column({
        type: 'varchar'
    })
    channel: CampaignChannel;

    @Column({ name: 'content_template', type: 'text', nullable: true })
    contentTemplate?: string;

    @Column({ name: 'wait_time', nullable: true })
    waitTime?: string; // Ex: "2 days", "1 hour"
}
