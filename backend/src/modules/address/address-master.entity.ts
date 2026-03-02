import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';

@Entity('address_master')
export class AddressMaster {
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @Index()
    @Column({ length: 20 })
    cep: string;

    @Column({ length: 255 })
    logradouro: string;

    @Column({ length: 255 })
    bairro: string;

    @Column({ length: 255 })
    cidade: string;

    @Column({ length: 50 })
    estado: string;

    @Column({ length: 100, default: 'Brasil' })
    pais: string;

    @Column({ length: 20, default: 'API' })
    origem: string;

    @Column({ default: true })
    ativo: boolean;

    @CreateDateColumn()
    created_at: Date;

    @UpdateDateColumn()
    updated_at: Date;
}
