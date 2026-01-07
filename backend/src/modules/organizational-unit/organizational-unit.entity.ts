import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, JoinColumn, CreateDateColumn, UpdateDateColumn, Index, ManyToMany, JoinTable } from 'typeorm';
import { User } from '../users/user.entity';
// import { OrganizationalUnitManagerHistory } from './organizational-unit-manager-history.entity';

// Imports fixed
import { Address } from '../address/address.entity';
import { CostCenter } from '../cost-center/cost-center.entity';

import { BaseEntity } from '../../shared/base.entity';

@Entity('organizational_units')
export class OrganizationalUnit extends BaseEntity {


    @Column({ length: 20, unique: true })
    @Index()
    code: string;

    @Column({ length: 255 })
    @Index()
    name: string;

    @Column({ length: 20 })
    @Index()
    acronym: string;

    @Column({ length: 1000, nullable: true })
    description: string;

    @Column({ name: 'start_date', type: 'date' })
    startDate: Date;

    @Column({ name: 'end_date', type: 'date', nullable: true })
    endDate: Date;

    @ManyToMany(() => Address, { cascade: true })
    @JoinTable({
        name: 'organizational_unit_addresses',
        joinColumn: { name: 'organizational_unit_id', referencedColumnName: 'id' },
        inverseJoinColumn: { name: 'address_id', referencedColumnName: 'id' }
    })
    addresses: Address[];

    @ManyToOne(() => CostCenter)
    @JoinColumn({ name: 'cost_center_id' })
    costCenter: CostCenter;

    @Column({ name: 'cost_center_id', insert: false, update: false })
    costCenterId: string;

    @ManyToOne(() => OrganizationalUnit, (ou) => ou.children, { nullable: true })
    @JoinColumn({ name: 'parent_id' })
    parent: OrganizationalUnit;

    @Column({ name: 'parent_id', nullable: true, insert: false, update: false })
    parentId: string;

    @OneToMany(() => OrganizationalUnit, (ou) => ou.parent)
    children: OrganizationalUnit[];

    @ManyToOne(() => User)
    @JoinColumn({ name: 'manager_id' })
    manager: User;

    @Column({ name: 'manager_id', nullable: true, insert: false, update: false })
    managerId: string;

    // @OneToMany(() => OrganizationalUnitManagerHistory, (history) => history.organizationalUnit)
    // managerHistory: OrganizationalUnitManagerHistory[];
}
