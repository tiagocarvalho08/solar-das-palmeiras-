import { Entity, Column, ManyToOne, JoinColumn, DeleteDateColumn } from 'typeorm';
import { BaseEntity } from '../../shared/base.entity';
import { User } from '../users/user.entity';
import { OrganizationalUnit } from '../organizational-unit/organizational-unit.entity';
import { CampaignStatus } from './campaign-status.enum';
import { CampaignType } from './campaign-type.enum';
import { ApiProperty } from '@nestjs/swagger';

@Entity('campaigns_campaigns')
export class Campaign extends BaseEntity {
    @ApiProperty({ description: 'Nome da Campanha' })
    @Column({ name: 'name', length: 255 })
    name: string;

    @ApiProperty({ description: 'Detalhamento da campanha', required: false })
    @Column({ name: 'description', length: 1000, nullable: true })
    description?: string;

    @ApiProperty({ description: 'Estágio atual da campanha', enum: CampaignStatus })
    @Column({
        type: 'enum',
        enum: CampaignStatus,
        name: 'status'
    })
    status: CampaignStatus;

    @ApiProperty({ description: 'Modalidade de campanha', enum: CampaignType })
    @Column({
        type: 'enum',
        enum: CampaignType,
        name: 'type'
    })
    type: CampaignType;

    @ApiProperty({ description: 'Início da vigência' })
    @Column({ name: 'start_date', type: 'timestamp' })
    startDate: Date;

    @ApiProperty({ description: 'Fim da vigência' })
    @Column({ name: 'end_date', type: 'timestamp' })
    endDate: Date;

    @ApiProperty({ description: 'Meta atingida (0 a 100) preenchida manualmente' })
    @Column({ name: 'target_progress', type: 'int', default: 0 })
    targetProgress: number;

    @ApiProperty({ description: 'URL da Landing Page da Campanha', required: false })
    @Column({ name: 'landing_page_url', type: 'varchar', nullable: true })
    landingPageUrl?: string;

    // --- Relations ---

    @ManyToOne(() => User)
    @JoinColumn({ name: 'bravo_responsible_id' })
    bravoResponsible: User;

    @ApiProperty({ description: 'ID do responsável BRAVO' })
    @Column({ name: 'bravo_responsible_id' })
    bravoResponsibleId: string;

    @ManyToOne(() => OrganizationalUnit)
    @JoinColumn({ name: 'client_unit_id' })
    clientUnit: OrganizationalUnit;

    @ApiProperty({ description: 'ID da unidade cliente' })
    @Column({ name: 'client_unit_id' })
    clientUnitId: string;

    @ManyToOne(() => User)
    @JoinColumn({ name: 'client_responsible_id' })
    clientResponsible: User;

    @ApiProperty({ description: 'ID do responsável no cliente' })
    @Column({ name: 'client_responsible_id' })
    clientResponsibleId: string;

    // --- Personalização Visual ---

    @ApiProperty({ description: 'ID do arquivo de logo no Drive', required: false })
    @Column({ name: 'logo_file_id', type: 'uuid', nullable: true })
    logoFileId?: string;

    @ApiProperty({ description: 'Cor principal (hex)', required: false })
    @Column({ name: 'color1', type: 'varchar', length: 9, nullable: true })
    color1?: string;

    @ApiProperty({ description: 'Cor secundária (hex)', required: false })
    @Column({ name: 'color2', type: 'varchar', length: 9, nullable: true })
    color2?: string;

    @ApiProperty({ description: 'Cor terciária (hex)', required: false })
    @Column({ name: 'color3', type: 'varchar', length: 9, nullable: true })
    color3?: string;

    @ApiProperty({ description: 'Data de exclusão lógica' })
    @DeleteDateColumn({ name: 'deleted_at', nullable: true })
    deleted_at?: Date;
}
