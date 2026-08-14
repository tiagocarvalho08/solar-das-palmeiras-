import { Entity, Column, PrimaryColumn, ManyToOne, JoinColumn, ManyToMany, JoinTable } from 'typeorm';
import { OrganizationalUnit } from '../../organizational-unit/organizational-unit.entity';
import { Position } from '../../positions/entities/position.entity';
import { BaseEntity } from '../../../shared/base.entity';

@Entity('permissions_base_permissions')
export class Permission extends BaseEntity {
    @PrimaryColumn()
    declare id: string; // modulo_nomePermissao

    @Column()
    module: string;

    @Column()
    name: string;

    @Column({ type: 'text' })
    description: string;

    @Column({ name: 'is_sensitive', default: false })
    isSensitive: boolean;

    @Column({ name: 'responsible_unit_id', nullable: true })
    responsibleUnitId: string | null;

    @ManyToOne(() => OrganizationalUnit, { nullable: true })
    @JoinColumn({ name: 'responsible_unit_id' })
    responsibleUnit: OrganizationalUnit;

    @ManyToMany(() => Position)
    @JoinTable({
        name: 'permissions_permission_positions',
        joinColumn: { name: 'permission_id', referencedColumnName: 'id' },
        inverseJoinColumn: { name: 'position_id', referencedColumnName: 'id' }
    })
    allowedPositions: Position[];

    @Column({ name: 'end_date', type: 'timestamp', nullable: true })
    endDate: Date | null;
}
