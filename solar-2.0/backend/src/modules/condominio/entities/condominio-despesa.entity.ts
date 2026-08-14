import { Entity, Column, DeleteDateColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';

export enum DespesaStatus {
    PAGA = 'PAGA',
    A_PAGAR = 'A PAGAR'
}

@Entity('condominio_despesas')
export class CondominioDespesa extends BaseEntity {
    @Column({ type: 'varchar', length: 255 })
    title: string;

    @Column({ type: 'varchar', length: 100 })
    category: string;

    @Column({ type: 'decimal', precision: 10, scale: 2 })
    amount: number;

    @Column({ type: 'date' })
    dueDate: Date;

    @Column({ type: 'enum', enum: DespesaStatus, default: DespesaStatus.A_PAGAR })
    status: DespesaStatus;

    @Column({ type: 'boolean', default: false })
    isUrgent: boolean;

    @Column({ type: 'varchar', length: 100, nullable: true })
    paidBy: string;

    @Column({ type: 'varchar', length: 255, default: 'Solar das Palmeiras' })
    propertyName: string;

    @Column({ type: 'text', nullable: true })
    notes: string;

    @DeleteDateColumn({ name: 'deleted_at', nullable: true })
    deletedAt: Date | null;
}
