import { Entity, Column, ManyToOne, JoinColumn, Unique } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { Cycle } from './cycle.entity';
import { Product } from './product.entity';
import { Supplier } from './supplier.entity';

@Entity('flv_cycle_items')
@Unique(['cycleId', 'productId'])
export class CycleItem extends BaseEntity {
    @Column({ type: 'uuid', name: 'cycle_id' })
    cycleId: string;

    @ManyToOne(() => Cycle, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'cycle_id' })
    cycle: Cycle;

    @Column({ type: 'uuid', name: 'product_id' })
    productId: string;

    @ManyToOne(() => Product, { onDelete: 'RESTRICT' })
    @JoinColumn({ name: 'product_id' })
    product: Product;

    @Column({ type: 'uuid', name: 'default_supplier_id', nullable: true })
    defaultSupplierId: string | null;

    @ManyToOne(() => Supplier, { onDelete: 'SET NULL', nullable: true })
    @JoinColumn({ name: 'default_supplier_id' })
    defaultSupplier: Supplier | null;

    @Column({ type: 'integer', name: 'adjusted_qty', nullable: true })
    adjustedQty: number | null;
}

