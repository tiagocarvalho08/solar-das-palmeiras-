import { Entity, Column, PrimaryColumn, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, ManyToMany, JoinTable } from 'typeorm';
import { OrganizationalUnit } from '../../organizational-unit/organizational-unit.entity';
import { Position } from '../../positions/entities/position.entity';

@Entity('permissions')
export class Permission {
    @PrimaryColumn()
    id: string; // modulo_nomePermissao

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
        name: 'permission_positions',
        joinColumn: { name: 'permission_id', referencedColumnName: 'id' },
        inverseJoinColumn: { name: 'position_id', referencedColumnName: 'id' }
    })
    allowedPositions: Position[];

    @CreateDateColumn({ name: 'created_at' })
    createdAt: Date;

    @UpdateDateColumn({ name: 'updated_at' })
    updatedAt: Date;

    @Column({ name: 'end_date', type: 'timestamp', nullable: true })
    endDate: Date | null;
}
