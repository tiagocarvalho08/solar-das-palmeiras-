import { Entity, Column, DeleteDateColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';

@Entity('condominio_propriedades')
export class CondominioPropriedade extends BaseEntity {
    @Column({ type: 'varchar', length: 255 })
    name: string;

    @Column({ type: 'varchar', length: 20, default: '#10B981' })
    calendarBadgeColor: string;

    @Column({ type: 'decimal', precision: 10, scale: 2, default: 480.00 })
    defaultDailyRate: number;

    @Column({ type: 'decimal', precision: 10, scale: 2, default: 150.00 })
    cleaningFee: number;

    @Column({ type: 'int', default: 14 })
    maxCapacity: number;

    @Column({ type: 'text', nullable: true })
    contractPdfUrl: string;

    @Column({ type: 'text', nullable: true })
    wifiNetwork: string;

    @Column({ type: 'text', nullable: true })
    wifiPassword: string;

    @Column({ type: 'varchar', length: 10, default: '14:00' })
    checkInTime: string;

    @Column({ type: 'varchar', length: 10, default: '12:00' })
    checkOutTime: string;

    @Column({ type: 'text', nullable: true })
    guestMustBring: string;

    @Column({ type: 'text', nullable: true })
    houseRules: string;

    @Column({ type: 'simple-array', nullable: true })
    authorizedUsers: string[];

    @DeleteDateColumn({ name: 'deleted_at', nullable: true })
    deletedAt: Date | null;
}
