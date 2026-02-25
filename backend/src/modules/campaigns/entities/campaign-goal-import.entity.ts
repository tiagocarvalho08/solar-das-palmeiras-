import { Entity, Column, ManyToOne, JoinColumn, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { Campaign } from '../campaign.entity';
import { CampaignGoal } from './campaign-goal.entity';
import { GoalType } from '../enums/goal-type.enum';
import { ApiProperty } from '@nestjs/swagger';

@Entity('campaigns_goal_imports')
export class CampaignGoalImport extends BaseEntity {
    @ApiProperty({ description: 'ID da campanha associada' })
    @Column({ name: 'campaign_id', type: 'uuid' })
    campaignId: string;

    @ManyToOne(() => Campaign)
    @JoinColumn({ name: 'campaign_id' })
    campaign: Campaign;

    @ApiProperty({ description: 'Tipo de grupo (ex: Vendedor, Supervisor, Gerente)' })
    @Column({ name: 'group_type', type: 'varchar', length: 100 })
    groupType: string;

    @ApiProperty({ description: 'Tipo de meta', enum: GoalType })
    @Column({ name: 'goal_type', type: 'varchar', length: 20 })
    goalType: GoalType;

    @ApiProperty({ description: 'Versão incremental da importação' })
    @Column({ name: 'version', type: 'int' })
    version: number;

    @ApiProperty({ description: 'Nome original do arquivo importado' })
    @Column({ name: 'file_name', type: 'varchar', length: 500 })
    fileName: string;

    @ApiProperty({ description: 'Quantidade de registros importados' })
    @Column({ name: 'total_records', type: 'int' })
    totalRecords: number;

    @ApiProperty({ description: 'Se é a versão ativa' })
    @Column({ name: 'is_active', type: 'boolean', default: true })
    isActive: boolean;

    @ApiProperty({ description: 'ID do usuário que importou' })
    @Column({ name: 'imported_by_id', type: 'uuid' })
    importedById: string;

    @ApiProperty({ description: 'Nome do usuário que importou' })
    @Column({ name: 'imported_by_name', type: 'varchar', length: 255 })
    importedByName: string;

    @OneToMany(() => CampaignGoal, (goal) => goal.goalImport, { cascade: true })
    goals: CampaignGoal[];
}
