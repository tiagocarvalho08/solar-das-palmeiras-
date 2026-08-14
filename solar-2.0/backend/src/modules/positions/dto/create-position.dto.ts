import { IsBoolean, IsDateString, IsEnum, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, IsUUID, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { CreatePositionItemDto } from './create-position-item.dto';
import { PositionStatus } from '../entities/position.entity';
import { ApiProperty } from '@nestjs/swagger';

export class CreatePositionDto {
    @ApiProperty({ description: 'Nome do cargo' })
    @IsString()
    @IsNotEmpty()
    name: string;

    @ApiProperty({ description: 'Descrição do cargo', required: false })
    @IsString()
    @IsOptional()
    description?: string;

    @ApiProperty({ description: 'Família do cargo', required: false })
    @IsString()
    @IsOptional()
    jobFamily?: string;

    @ApiProperty({ description: 'Trilha de carreira', required: false })
    @IsString()
    @IsOptional()
    careerTrack?: string;

    @ApiProperty({ description: 'Nível hierárquico', required: false })
    @IsString()
    @IsOptional()
    level?: string;

    @ApiProperty({ description: 'Senioridade', required: false })
    @IsString()
    @IsOptional()
    seniority?: string;

    @ApiProperty({ description: 'Escopo de atuação', required: false })
    @IsString()
    @IsOptional()
    scope?: string;

    @ApiProperty({ description: 'Grau de autonomia', required: false })
    @IsString()
    @IsOptional()
    autonomyDegree?: string;

    @ApiProperty({ description: 'Grau de tomada de decisão', required: false })
    @IsString()
    @IsOptional()
    decisionMakingDegree?: string;

    @ApiProperty({ description: 'Critérios de progressão', required: false })
    @IsString()
    @IsOptional()
    progressionCriteria?: string;

    @ApiProperty({ description: 'Critérios de avaliação', required: false })
    @IsString()
    @IsOptional()
    evaluationCriteria?: string;

    @ApiProperty({ description: 'Expectativas de entrega', required: false })
    @IsString()
    @IsOptional()
    deliveryExpectations?: string;

    @ApiProperty({ description: 'Experiência mínima', required: false })
    @IsString()
    @IsOptional()
    minExperience?: string;

    @ApiProperty({ description: 'Elegível a promoção', required: false })
    @IsBoolean()
    @IsOptional()
    isPromotionEligible?: boolean;

    @ApiProperty({ description: 'Início da vigência (YYYY-MM-DD)' })
    @IsDateString() // Validates YYYY-MM-DD
    @IsNotEmpty()
    validFrom: string;

    @ApiProperty({ description: 'Fim da vigência (YYYY-MM-DD)', required: false })
    @IsDateString()
    @IsOptional()
    validTo?: string;

    @ApiProperty({ description: 'Status do cargo', enum: PositionStatus, required: false })
    @IsEnum(PositionStatus)
    @IsOptional()
    status?: PositionStatus;

    @ApiProperty({ description: 'Carga horária diária', minimum: 1, required: false })
    @IsInt()
    @Min(1)
    @IsOptional()
    workloadHoursDaily?: number;

    @ApiProperty({ description: 'ID da Unidade Organizacional', required: false })
    @IsUUID()
    @IsOptional()
    organizationalUnitId?: string;

    @ApiProperty({ description: 'ID do cargo anterior', required: false })
    @IsUUID()
    @IsOptional()
    previousPositionId?: string;

    @ApiProperty({ description: 'ID do próximo cargo', required: false })
    @IsUUID()
    @IsOptional()
    nextPositionId?: string;

    @ApiProperty({ description: 'Itens detalhados do cargo', type: [CreatePositionItemDto], required: false })
    @IsOptional()
    @ValidateNested({ each: true })
    @Type(() => CreatePositionItemDto)
    items?: CreatePositionItemDto[];
}
