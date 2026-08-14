import { Entity, Column, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { CampaignStep } from './campaign-step.entity';

export enum CampaignStatus {
    DRAFT = 'DRAFT',
    ACTIVE = 'ACTIVE',
    FINISHED = 'FINISHED',
}

@Entity('salespilot_campaigns')
export class Campaign extends BaseEntity {
    @Column()
    name: string;

    @Column({ type: 'text', nullable: true })
    briefing: string;

    @Column({ type: 'text', nullable: true })
    targetTags: string;

    @Column({ default: true })
    isActive: boolean;

    @Column({ type: 'text', nullable: true })
    prompt?: string;

    @Column({ name: 'prompt_path', nullable: true })
    promptPath?: string;

    @Column({ nullable: true })
    objective?: string;

    @Column({
        type: 'varchar',
        default: CampaignStatus.DRAFT
    })
    status: CampaignStatus;

    @OneToMany(() => CampaignStep, (step) => step.campaign, { cascade: true })
    steps: CampaignStep[];
}
