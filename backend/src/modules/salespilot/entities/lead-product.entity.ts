import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { Lead } from './lead.entity';

@Entity('salespilot_lead_products')
export class LeadProduct extends BaseEntity {
    @Column()
    name: string;

    @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
    value: number;

    @ManyToOne(() => Lead, (lead) => lead.products, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'lead_id' })
    lead: Lead;

    @Column({ name: 'lead_id' })
    leadId: string;
}
