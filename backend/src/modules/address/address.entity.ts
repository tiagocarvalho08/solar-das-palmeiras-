import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { AddressMaster } from './address-master.entity';

@Entity('addresses')
export class Address {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Column()
    address_master_id: string;

    @ManyToOne(() => AddressMaster)
    @JoinColumn({ name: 'address_master_id' })
    master: AddressMaster;

    @Column({ length: 20 })
    numero: string;

    @Column({ length: 255, nullable: true })
    complemento: string;

    @Column({ length: 100, nullable: true })
    apelido: string;

    @Column({ default: true })
    ativo: boolean;

    @CreateDateColumn()
    created_at: Date;

    @UpdateDateColumn()
    updated_at: Date;
}
