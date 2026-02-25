import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { CampaignGoalImport } from './campaign-goal-import.entity';
import { ApiProperty } from '@nestjs/swagger';

@Entity('campaigns_goals')
export class CampaignGoal extends BaseEntity {
    @ApiProperty({ description: 'ID do lote de importação' })
    @Column({ name: 'import_id', type: 'uuid' })
    importId: string;

    @ManyToOne(() => CampaignGoalImport, (imp) => imp.goals)
    @JoinColumn({ name: 'import_id' })
    goalImport: CampaignGoalImport;

    @ApiProperty({ description: 'Código do participante (do arquivo)' })
    @Column({ name: 'participant_code', type: 'varchar', length: 100 })
    participantCode: string;

    @ApiProperty({ description: 'Nome do participante (do arquivo)' })
    @Column({ name: 'participant_name', type: 'varchar', length: 255 })
    participantName: string;

    @ApiProperty({ description: 'Posição no ranking', required: false })
    @Column({ name: 'ranking_position', type: 'int', nullable: true })
    rankingPosition?: number;

    @ApiProperty({ description: 'Pontuação (campo livre)' })
    @Column({ name: 'score', type: 'varchar', length: 100 })
    score: string;

    @ApiProperty({ description: 'Nome do grupo' })
    @Column({ name: 'group_name', type: 'varchar', length: 255 })
    groupName: string;

    @ApiProperty({ description: 'Valor do GAP (campo livre)', required: false })
    @Column({ name: 'gap_value', type: 'varchar', length: 100, nullable: true })
    gapValue?: string;

    @ApiProperty({ description: 'Meta Individual (campo livre)', required: false })
    @Column({ name: 'goal_value', type: 'varchar', length: 100, nullable: true })
    goalValue?: string;

    @ApiProperty({ description: 'ID do usuário vinculado no sistema', required: false })
    @Column({ name: 'user_id', type: 'uuid', nullable: true })
    userId?: string;
}
