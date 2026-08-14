import { Entity, Column, DeleteDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { CondominioPropriedade } from './condominio-propriedade.entity';

export enum ReservaStatus {
    PENDENTE = 'Pendente',
    PARCIAL = 'Parcialmente Pago',
    QUITADO = 'Quitado',
    CANCELADO = 'Cancelado'
}

@Entity('condominio_reservas')
export class CondominioReserva extends BaseEntity {
    @Column({ type: 'varchar', length: 255 })
    guestName: string;

    @Column({ type: 'varchar', length: 50 })
    guestPhone: string;

    @Column({ type: 'varchar', length: 20, nullable: true })
    guestCpf: string;

    @Column({ type: 'date' })
    checkInDate: Date;

    @Column({ type: 'date' })
    checkOutDate: Date;

    @Column({ type: 'int' })
    nightsCount: number;

    @Column({ type: 'decimal', precision: 10, scale: 2 })
    dailyRate: number;

    @Column({ type: 'decimal', precision: 10, scale: 2, default: 150.00 })
    cleaningFee: number;

    @Column({ type: 'decimal', precision: 10, scale: 2, default: 0.00 })
    extraFees: number;

    @Column({ type: 'decimal', precision: 10, scale: 2 })
    totalAmount: number;

    @Column({ type: 'decimal', precision: 10, scale: 2, default: 0.00 })
    downPaymentAmount: number;

    @Column({ type: 'decimal', precision: 10, scale: 2 })
    pendingBalance: number;

    @Column({ type: 'enum', enum: ReservaStatus, default: ReservaStatus.PENDENTE })
    status: ReservaStatus;

    @Column({ type: 'varchar', length: 100 })
    sellerName: string;

    @Column({ type: 'uuid', nullable: true })
    propertyId: string;

    @ManyToOne(() => CondominioPropriedade, { onDelete: 'SET NULL', nullable: true })
    @JoinColumn({ name: 'propertyId' })
    property: CondominioPropriedade;

    @DeleteDateColumn({ name: 'deleted_at', nullable: true })
    deletedAt: Date | null;
}
