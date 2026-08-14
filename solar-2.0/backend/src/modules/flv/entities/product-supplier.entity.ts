import { Entity, Column, ManyToOne, JoinColumn, Unique } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { Product } from './product.entity';
import { Supplier } from './supplier.entity';

@Entity('flv_product_suppliers')
@Unique(['productId', 'supplierId'])
export class ProductSupplier extends BaseEntity {
    @Column({ type: 'uuid', name: 'product_id' })
    productId: string;

    @ManyToOne(() => Product, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'product_id' })
    product: Product;

    @Column({ type: 'uuid', name: 'supplier_id' })
    supplierId: string;

    @ManyToOne(() => Supplier, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'supplier_id' })
    supplier: Supplier;

    @Column({ type: 'decimal', precision: 10, scale: 2, default: 0.0 })
    price: number;
}
