import { Entity, Column, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { User } from '../../users/user.entity';
import { Interaction } from './interaction.entity';
import { LeadProduct } from './lead-product.entity';

export enum LeadStatus {
    NEW = 'NEW',
    CONTACT = 'CONTACT',
    NEGOTIATION = 'NEGOTIATION',
    WON = 'WON',
    LOST = 'LOST',
}

@Entity('salespilot_leads')
export class Lead extends BaseEntity {
    @Column()
    name: string;

    @Column({ nullable: true })
    company?: string;

    @Column({ nullable: true })
    whatsapp?: string;

    @Column({ nullable: true })
    email?: string;

    @Column({ nullable: true })
    tags?: string; // Delimited by comma

    @Column({
        type: 'varchar',
        default: LeadStatus.NEW
    })
    status: LeadStatus;

    @ManyToOne(() => User, { nullable: true })
    @JoinColumn({ name: 'responsible_id' })
    responsible: User | null;

    @Column({ name: 'responsible_id', nullable: true })
    responsibleId: string | null;

    @Column({ name: 'is_ai_managed', default: false })
    isAiManaged: boolean;

    @Column({ name: 'ai_summary', type: 'text', nullable: true })
    aiSummary?: string;

    @Column({ name: 'summary_updated_at', type: 'timestamp', nullable: true })
    summaryUpdatedAt?: Date;

    @Column({ name: 'behavioral_analysis', type: 'text', nullable: true })
    behavioralAnalysis?: string;

    @Column({ name: 'closure_probability', type: 'int', default: 0 })
    closureProbability: number;

    @Column({ name: 'negotiation_value', type: 'decimal', precision: 12, scale: 2, default: 0 })
    negotiationValue: number;

    @Column({ name: 'sale_date', type: 'timestamp', nullable: true })
    saleDate?: Date;

    @Column({ type: 'text', nullable: true })
    observations?: string;

    @OneToMany(() => LeadProduct, (product) => product.lead)
    products: LeadProduct[];

    @OneToMany(() => Interaction, (interaction) => interaction.lead)
    interactions: Interaction[];
}
