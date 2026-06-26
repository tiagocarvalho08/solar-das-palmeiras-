import { Entity, Column, ManyToOne, JoinColumn, Unique } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { Store } from './store.entity';
import { Product } from './product.entity';

@Entity('flv_stock_history')
@Unique(['storeId', 'productId', 'date'])
export class StockHistory extends BaseEntity {
    @Column({ type: 'uuid', name: 'store_id' })
    storeId: string;

    @ManyToOne(() => Store, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'store_id' })
    store: Store;

    @Column({ type: 'uuid', name: 'product_id' })
    productId: string;

    @ManyToOne(() => Product, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'product_id' })
    product: Product;

    @Column({ type: 'date' })
    date: Date; // Apenas a data YYYY-MM-DD

    @Column({ type: 'integer', name: 'current_stock', default: 0 })
    currentStock: number; // Saldo de estoque daquele dia

    @Column({ type: 'integer', name: 'historic_consumption', default: 0 })
    historicConsumption: number; // Consumo real ou previsto registrado naquele dia
}
