import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { OrganizationalUnit } from '../../organizational-unit/organizational-unit.entity';
import { DumontWorkflow } from './dumont-workflow.entity';

@Entity('dumont_account')
export class DumontAccount {
    @ApiProperty({ description: 'ID único da conta Dumont' })
    @PrimaryGeneratedColumn('uuid')
    id: string;

    @ApiProperty({ description: 'Nome da conta corporativa' })
    @Column({ type: 'varchar', length: 255 })
    name: string;

    @ApiProperty({ description: 'ID da Unidade Organizacional vinculada' })
    @Column({ type: 'uuid', name: 'organizational_unit_id' })
    organizational_unit_id: string;

    @ManyToOne(() => OrganizationalUnit)
    @JoinColumn({ name: 'organizational_unit_id' })
    organizational_unit: OrganizationalUnit;

    @OneToMany(() => DumontWorkflow, (workflow) => workflow.account)
    workflows: DumontWorkflow[];

    @ApiProperty({ description: 'Data de início da conta' })
    @Column({ type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP', name: 'start_date' })
    start_date: Date;

    @ApiProperty({ description: 'Limite de créditos semanais' })
    @Column({ type: 'int', default: 0, name: 'weekly_credits_limit' })
    weekly_credits_limit: number;

    @ApiProperty({ description: 'Data de encerramento da conta', required: false })
    @Column({ type: 'timestamptz', nullable: true, name: 'end_date' })
    end_date: Date | null;

    @CreateDateColumn({ type: 'timestamptz' })
    created_at: Date;

    @UpdateDateColumn({ type: 'timestamptz' })
    updated_at: Date;
}
