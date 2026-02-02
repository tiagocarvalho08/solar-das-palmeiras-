import { IsString, IsNotEmpty, IsOptional, IsInt, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateLaneDto {
    @ApiProperty({ description: 'Nome da raia', example: 'To Do' })
    @IsString()
    @IsNotEmpty()
    name: string;

    @ApiPropertyOptional({ description: 'Ordem da raia (calculado automaticamente se omitido)' })
    @IsInt()
    @Min(0)
    @IsOptional()
    order?: number;
}
