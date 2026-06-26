import { Entity, Column, ManyToOne, JoinColumn, Unique, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { Cycle } from './cycle.entity';
import { Store } from './store.entity';
import { StoreOrderItem } from './store-order-item.entity';

export enum StoreOrderStatus {
    PENDENTE = 'PENDENTE',
    EM_ANDAMENTO = 'EM_ANDAMENTO',
    CONCLUIDO = 'CONCLUIDO'
}

@Entity('flv_store_orders')
@Unique(['cycleId', 'storeId'])
export class StoreOrder extends BaseEntity {
    @Column({ type: 'uuid', name: 'cycle_id' })
    cycleId: string;

    @ManyToOne(() => Cycle, { onDelete: 'CASCADE' })
    @JoinColumn({ name: 'cycle_id' })
    cycle: Cycle;

    @Column({ type: 'uuid', name: 'store_id' })
    storeId: string;

    @ManyToOne(() => Store, { onDelete: 'RESTRICT' })
    @JoinColumn({ name: 'store_id' })
    store: Store;

    @Column({ type: 'varchar', length: 50, default: StoreOrderStatus.PENDENTE })
    status: StoreOrderStatus;

    @OneToMany('StoreOrderItem', 'storeOrder', { cascade: true })
    items: StoreOrderItem[];
}
