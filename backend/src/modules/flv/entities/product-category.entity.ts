import { Entity, Column } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';

@Entity('flv_product_categories')
export class ProductCategory extends BaseEntity {
    @Column({ type: 'varchar', length: 100, unique: true })
    name: string;

    @Column({ type: 'varchar', length: 50, default: '#2c5aa0' })
    color: string;
}
