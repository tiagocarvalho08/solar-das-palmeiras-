import { IsString, IsNotEmpty, IsOptional, IsEnum, IsDateString, IsUUID, IsInt } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { CampaignStatus } from '../campaign-status.enum';
import { CampaignType } from '../campaign-type.enum';

export class CreateCampaignDto {
    @ApiProperty({ description: 'Nome da Campanha', example: 'Black Friday 2026' })
    @IsString()
    @IsNotEmpty()
    name: string;

    @ApiProperty({ description: 'Detalhamento da campanha', example: 'Campanha focada em faturamento de fim de ano.', required: false })
    @IsString()
    @IsOptional()
    description?: string;

    @ApiProperty({ description: 'Estágio atual da campanha', enum: CampaignStatus })
    @IsEnum(CampaignStatus)
    @IsNotEmpty()
    status: CampaignStatus;

    @ApiProperty({ description: 'Modalidade de campanha', enum: CampaignType })
    @IsEnum(CampaignType)
    @IsNotEmpty()
    type: CampaignType;

    @ApiProperty({ description: 'Início da vigência', example: '2026-03-01T00:00:00Z' })
    @IsDateString()
    @IsNotEmpty()
    startDate: string;

    @ApiProperty({ description: 'Fim da vigência', example: '2026-12-31T23:59:59Z' })
    @IsDateString()
    @IsNotEmpty()
    endDate: string;

    @ApiProperty({ description: 'ID do responsável BRAVO', example: 'd290f1ee-6c54-4b01-90e6-d701748f0851' })
    @IsUUID()
    @IsNotEmpty()
    bravoResponsibleId: string;

    @ApiProperty({ description: 'ID da unidade cliente', example: 'a123b456-c78d-90ef-g123-h456i789j000' })
    @IsUUID()
    @IsNotEmpty()
    clientUnitId: string;

    @ApiProperty({ description: 'ID do responsável no cliente', example: 'b123c456-d78e-90ff-h123-i456j789k000' })
    @IsUUID()
    @IsNotEmpty()
    clientResponsibleId: string;

    @ApiProperty({ description: 'ID do logo no Drive', required: false })
    @IsString()
    @IsOptional()
    logoFileId?: string;

    @ApiProperty({ description: 'Cor principal', required: false })
    @IsString()
    @IsOptional()
    color1?: string;

    @ApiProperty({ description: 'Cor secundária', required: false })
    @IsString()
    @IsOptional()
    color2?: string;

    @ApiProperty({ description: 'Cor do texto', required: false })
    @IsString()
    @IsOptional()
    color3?: string;

    @ApiProperty({ description: 'Meta Atingida (0 a 100)', required: false })
    @IsInt()
    @IsOptional()
    targetProgress?: number;

    @ApiProperty({ description: 'URL da Landing Page', required: false })
    @IsString()
    @IsOptional()
    landingPageUrl?: string;
}
