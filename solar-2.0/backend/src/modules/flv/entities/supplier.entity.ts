import { Entity, Column, DeleteDateColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';

@Entity('flv_suppliers')
export class Supplier extends BaseEntity {
    @Column({ type: 'varchar', length: 255 })
    name: string;

    @Column({ type: 'varchar', length: 255, nullable: true })
    email: string | null;

    @Column({ type: 'varchar', length: 50, nullable: true })
    phone: string | null;

    @Column({ type: 'varchar', length: 20, nullable: true })
    cnpj: string | null;

    @DeleteDateColumn({ name: 'deleted_at', nullable: true })
    deletedAt: Date | null;
}
