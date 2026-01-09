import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, JoinColumn, CreateDateColumn, UpdateDateColumn, Index, ManyToMany, JoinTable } from 'typeorm';
import { User } from '../users/user.entity';
// import { OrganizationalUnitManagerHistory } from './organizational-unit-manager-history.entity';

// Imports fixed
import { Address } from '../address/address.entity';
import { CostCenter } from '../cost-center/cost-center.entity';

import { BaseEntity } from '../../shared/base.entity';
import { ApiProperty } from '@nestjs/swagger';

@Entity('organizational_units')
export class OrganizationalUnit extends BaseEntity {


    @ApiProperty({ description: 'Código único da UO' })
    @Column({ length: 20, unique: true })
    @Index()
    code: string;

    @ApiProperty({ description: 'Nome da Unidade Organizacional' })
    @Column({ length: 255 })
    @Index()
    name: string;

    @ApiProperty({ description: 'Sigla da UO' })
    @Column({ length: 20 })
    @Index()
    acronym: string;

    @ApiProperty({ description: 'Descrição detalhada', required: false })
    @Column({ length: 1000, nullable: true })
    description: string;

    @ApiProperty({ description: 'Data de início de vigência' })
    @Column({ name: 'start_date', type: 'date' })
    startDate: Date;

    @ApiProperty({ description: 'Data de término de vigência', required: false })
    @Column({ name: 'end_date', type: 'date', nullable: true })
    endDate: Date;

    @ApiProperty({ description: 'Endereços vinculados', type: [Address], required: false })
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

    @ApiProperty({ description: 'ID do Centro de Custo', required: false })
    @Column({ name: 'cost_center_id', insert: false, update: false })
    costCenterId: string;

    @ManyToOne(() => OrganizationalUnit, (ou) => ou.children, { nullable: true })
    @JoinColumn({ name: 'parent_id' })
    parent: OrganizationalUnit;

    @ApiProperty({ description: 'ID da Unidade Pai', required: false })
    @Column({ name: 'parent_id', nullable: true, insert: false, update: false })
    parentId: string;

    @OneToMany(() => OrganizationalUnit, (ou) => ou.parent)
    children: OrganizationalUnit[];

    @ManyToOne(() => User)
    @JoinColumn({ name: 'manager_id' })
    manager: User;

    @ApiProperty({ description: 'ID do Gestor', required: false })
    @Column({ name: 'manager_id', nullable: true, insert: false, update: false })
    managerId: string;

    // @OneToMany(() => OrganizationalUnitManagerHistory, (history) => history.organizationalUnit)
    // managerHistory: OrganizationalUnitManagerHistory[];
}
