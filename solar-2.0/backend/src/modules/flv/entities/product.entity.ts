import { Entity, Column, DeleteDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { ProductCategory } from './product-category.entity';

@Entity('flv_products')
export class Product extends BaseEntity {
    @Column({ type: 'varchar', length: 255 })
    name: string;

    @Column({ type: 'uuid', name: 'category_id' })
    categoryId: string;

    @ManyToOne(() => ProductCategory, { onDelete: 'RESTRICT' })
    @JoinColumn({ name: 'category_id' })
    category: ProductCategory;

    @Column({ type: 'varchar', length: 50 })
    unit: string; // cx, kg, un, maço

    @Column({ type: 'decimal', precision: 10, scale: 2, name: 'box_weight', default: 1.0 })
    boxWeight: number; // Peso por caixa (ou 1 se for venda por unidade)

    @Column({ type: 'text', name: 'photo_url', nullable: true })
    photoUrl: string | null;

    @Column({ type: 'integer', name: 'min_multiple', default: 1 })
    minMultiple: number; // Múltiplo de pedido (aceita múltiplos de X)

    @DeleteDateColumn({ name: 'deleted_at', nullable: true })
    deletedAt: Date | null;
}
