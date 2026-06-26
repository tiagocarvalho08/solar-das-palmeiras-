import { Entity, Column, ManyToOne, JoinColumn, Unique, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { Cycle } from './cycle.entity';
import { Supplier } from './supplier.entity';
import { PurchaseOrderItem } from './purchase-order-item.entity';

export enum PurchaseOrderStatus {
    PENDENTE = 'PENDENTE',
    CONFIRMADO = 'CONFIRMADO',
    SOLICITADO_AJUSTE = 'SOLICITADO_AJUSTE'
}

@Entity('flv_purchase_orders')
@Unique(['cycleId', 'supplierId'])
export class PurchaseOrder extends BaseEntity {
    @Column({ type: 'uuid', name: 'cycle_id' })
    cycleId: string;

    @ManyToOne(() => Cycle, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'cycle_id' })
    cycle: Cycle;

    @Column({ type: 'uuid', name: 'supplier_id' })
    supplierId: string;

    @ManyToOne(() => Supplier, { onDelete: 'RESTRICT' })
    @JoinColumn({ name: 'supplier_id' })
    supplier: Supplier;

    @Column({ type: 'varchar', length: 100, unique: true })
    code: string; // Ex: FLV-858628-S0F434

    @Column({ type: 'varchar', length: 255, unique: true })
    token: string; // Token único na URL pública

    @Column({ type: 'varchar', length: 50, default: PurchaseOrderStatus.PENDENTE })
    status: PurchaseOrderStatus;

    @Column({ type: 'integer', name: 'total_volume', default: 0 })
    totalVolume: number;

    @Column({ type: 'timestamp', name: 'generated_at', default: () => 'CURRENT_TIMESTAMP' })
    generatedAt: Date;

    @OneToMany('PurchaseOrderItem', 'purchaseOrder', { cascade: true })
    items: PurchaseOrderItem[];
}
