import { Entity, Column, ManyToOne, JoinColumn, Index } from 'typeorm';
import { BaseEntity } from '../../../shared/base.entity';
import { CampaignGoalImport } from './campaign-goal-import.entity';
import { ApiProperty } from '@nestjs/swagger';
import { Address } from '../../address/address.entity';

export enum ConfirmationStatus {
    PENDENTE = 'Pendente',
    CONFIRMADO = 'Confirmado',
    EMAIL_INVALIDO = 'Email inválido',
    ERRO_IMPORTACAO = 'Erro na Importação',
    CANCELADO = 'Cancelado',
}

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

    @ApiProperty({ description: 'E-mail do participante' })
    @Column({ name: 'email', type: 'varchar', length: 255, nullable: true })
    email?: string;

    @ApiProperty({ description: 'Telefone do participante' })
    @Column({ name: 'phone_number', type: 'varchar', length: 20, nullable: true })
    phoneNumber?: string;

    @ApiProperty({ description: 'Status de confirmação', enum: ConfirmationStatus })
    @Column({
        name: 'confirmation_status',
        type: 'varchar',
        length: 50,
        default: ConfirmationStatus.PENDENTE,
    })
    confirmationStatus: ConfirmationStatus;

    @ApiProperty({ description: 'Token único para confirmação' })
    @Index()
    @Column({ name: 'confirmation_token', type: 'uuid', nullable: true })
    confirmationToken?: string;

    @ApiProperty({ description: 'Data da confirmação', required: false })
    @Column({ name: 'confirmed_at', type: 'timestamp', nullable: true })
    confirmedAt?: Date;

    @ApiProperty({ description: 'ID do endereço vinculado', required: false })
    @Column({ name: 'address_id', type: 'uuid', nullable: true })
    addressId?: string;

    @ApiProperty({ description: 'Observações de erro na importação', required: false })
    @Column({ name: 'observations', type: 'text', nullable: true })
    observations?: string;

    @ManyToOne(() => Address)
    @JoinColumn({ name: 'address_id' })
    address?: Address;
}
