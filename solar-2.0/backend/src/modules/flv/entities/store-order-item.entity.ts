import { Entity, Column, ManyToOne, JoinColumn, Unique } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { StoreOrder } from './store-order.entity';
import { Product } from './product.entity';

export enum StoreOrderItemStatus {
    PENDENTE = 'PENDENTE',
    CONFIRMADO = 'CONFIRMADO',
    CANCELADO = 'CANCELADO'
}

@Entity('flv_store_order_items')
@Unique(['storeOrderId', 'productId'])
export class StoreOrderItem extends BaseEntity {
    @Column({ type: 'uuid', name: 'store_order_id' })
    storeOrderId: string;

    @ManyToOne(() => StoreOrder, (order) => order.items, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'store_order_id' })
    storeOrder: StoreOrder;

    @Column({ type: 'uuid', name: 'product_id' })
    productId: string;

    @ManyToOne(() => Product, { onDelete: 'RESTRICT' })
    @JoinColumn({ name: 'product_id' })
    product: Product;

    @Column({ type: 'integer', name: 'suggested_qty', default: 0 })
    suggestedQty: number;

    @Column({ type: 'integer', name: 'ordered_qty', nullable: true })
    orderedQty: number | null; // Nulo até que o gestor decida (ou confirme/cancele)

    @Column({ type: 'varchar', length: 50, default: StoreOrderItemStatus.PENDENTE })
    status: StoreOrderItemStatus;

    @Column({ type: 'varchar', length: 255, name: 'cancel_reason', nullable: true })
    cancelReason: string | null;
}
