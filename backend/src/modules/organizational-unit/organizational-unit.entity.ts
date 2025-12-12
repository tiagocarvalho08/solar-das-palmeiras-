import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, JoinColumn, CreateDateColumn, UpdateDateColumn, Index, ManyToMany, JoinTable } from 'typeorm';
import { Address } from '../address/address.entity';
import { CostCenter } from '../cost-center/cost-center.entity';

@Entity('organizational_units')
export class OrganizationalUnit {
    @PrimaryGeneratedColumn('uuid')
    id: string;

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

    @Column({ name: 'cost_center_id' })
    costCenterId: string;

    @ManyToOne(() => OrganizationalUnit, (ou) => ou.children, { nullable: true })
    @JoinColumn({ name: 'parent_id' })
    parent: OrganizationalUnit;

    @Column({ name: 'parent_id', nullable: true })
    parentId: string;

    @OneToMany(() => OrganizationalUnit, (ou) => ou.parent)
    children: OrganizationalUnit[];

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;
}
