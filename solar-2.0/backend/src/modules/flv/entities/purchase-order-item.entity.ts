import { Entity, Column, ManyToOne, JoinColumn, Unique } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { PurchaseOrder } from './purchase-order.entity';
import { Product } from './product.entity';

@Entity('flv_purchase_order_items')
@Unique(['purchaseOrderId', 'productId'])
export class PurchaseOrderItem extends BaseEntity {
    @Column({ type: 'uuid', name: 'purchase_order_id' })
    purchaseOrderId: string;

    @ManyToOne(() => PurchaseOrder, (order) => order.items, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'purchase_order_id' })
    purchaseOrder: PurchaseOrder;

    @Column({ type: 'uuid', name: 'product_id' })
    productId: string;

    @ManyToOne(() => Product, { onDelete: 'RESTRICT' })
    @JoinColumn({ name: 'product_id' })
    product: Product;

    @Column({ type: 'integer' })
    quantity: number;

    @Column({ type: 'varchar', length: 50 })
    unit: string;
}
