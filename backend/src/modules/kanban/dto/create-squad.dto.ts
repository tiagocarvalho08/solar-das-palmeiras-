import { IsString, IsNotEmpty, IsOptional, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateSquadDto {
    @ApiProperty({ description: 'Nome da squad', example: 'Squad Alpha' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(100)
    name: string;

    @ApiPropertyOptional({ description: 'Objetivo da squad', example: 'Desenvolver o módulo de vendas' })
    @IsString()
    @IsOptional()
    @MaxLength(500)
    objective?: string;
}
