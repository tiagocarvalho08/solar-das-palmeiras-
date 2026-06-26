import { Entity, Column } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';

export enum CycleStatus {
    EM_ANDAMENTO = 'EM_ANDAMENTO',
    CONCLUIDO = 'CONCLUIDO'
}

@Entity('flv_cycles')
export class Cycle extends BaseEntity {
    @Column({ type: 'timestamp', name: 'order_date' })
    orderDate: Date;

    @Column({ type: 'timestamp', name: 'delivery_date' })
    deliveryDate: Date;

    @Column({ type: 'varchar', length: 50, default: CycleStatus.EM_ANDAMENTO })
    status: CycleStatus;
}
