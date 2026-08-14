import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../shared/base.entity';
import { OrganizationalUnit } from './organizational-unit.entity';
import { User } from '../users/user.entity';

@Entity('organizational_units_manager_histories')
export class OrganizationalUnitManagerHistory extends BaseEntity {

    @ManyToOne(() => OrganizationalUnit)
    @JoinColumn({ name: 'organizational_unit_id' })
    organizationalUnit: OrganizationalUnit;

    @Column({ name: 'organizational_unit_id', insert: false, update: false })
    organizationalUnitId: string;

    @ManyToOne(() => User)
    @JoinColumn({ name: 'manager_id' })
    manager: User;

    @Column({ name: 'manager_id', insert: false, update: false })
    managerId: string;

    @Column({ name: 'start_date', type: 'timestamp' })
    startDate: Date;

    @Column({ name: 'end_date', type: 'timestamp', nullable: true })
    endDate: Date;
}
