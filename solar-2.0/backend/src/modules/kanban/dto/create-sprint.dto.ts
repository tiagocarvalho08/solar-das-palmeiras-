import { IsString, IsNotEmpty, IsOptional, IsDateString, IsBoolean } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateSprintDto {
    @ApiProperty({ description: 'Nome da sprint', example: 'Sprint 1' })
    @IsString()
    @IsNotEmpty()
    name: string;

    @ApiPropertyOptional({ description: 'Objetivo da sprint' })
    @IsString()
    @IsOptional()
    goal?: string;

    @ApiProperty({ description: 'Data de início', example: '2026-02-01' })
    @IsDateString()
    @IsNotEmpty()
    startDate: string;

    @ApiProperty({ description: 'Data de fim', example: '2026-02-15' })
    @IsDateString()
    @IsNotEmpty()
    endDate: string;

    @ApiPropertyOptional({ description: 'Copiar raias da sprint anterior', default: true })
    @IsBoolean()
    @IsOptional()
    copyLanesFromPrevious?: boolean = true;

    @ApiPropertyOptional({ description: 'ID da sprint de onde copiar as raias' })
    @IsString()
    @IsOptional()
    copyLanesFromSprintId?: string;
}
