import { Entity, Column, DeleteDateColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';

@Entity('flv_stores')
export class Store extends BaseEntity {
    @Column({ type: 'varchar', length: 50, unique: true })
    code: string;

    @Column({ type: 'varchar', length: 255 })
    name: string;

    @Column({ type: 'varchar', length: 100 })
    region: string;

    @Column({ type: 'varchar', length: 100 })
    cd: string;

    @Column({ type: 'varchar', length: 255 })
    manager: string;

    @DeleteDateColumn({ name: 'deleted_at', nullable: true })
    deletedAt: Date | null;
}
