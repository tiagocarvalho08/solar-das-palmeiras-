import { IsEnum, IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { GoalType } from '../enums/goal-type.enum';

export class ImportGoalsDto {
    @ApiProperty({ description: 'Tipo de grupo (ex: Vendedor, Supervisor, Gerente)' })
    @IsString({ message: 'Grupo deve ser uma string' })
    @IsNotEmpty({ message: 'Grupo é obrigatório' })
    groupType: string;

    @ApiProperty({ description: 'Tipo de meta', enum: GoalType })
    @IsEnum(GoalType, { message: 'Tipo de meta deve ser: FATURAMENTO ou COBERTURA' })
    @IsNotEmpty({ message: 'Tipo de meta é obrigatório' })
    goalType: GoalType;
}
