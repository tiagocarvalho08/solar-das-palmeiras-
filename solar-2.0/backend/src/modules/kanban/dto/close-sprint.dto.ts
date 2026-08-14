import { IsBoolean, IsOptional, IsUUID } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class CloseSprintDto {
    @ApiPropertyOptional({ description: 'Migrar cards pendentes para a próxima sprint', default: false })
    @IsBoolean()
    @IsOptional()
    migrateCards?: boolean = false;

    @ApiPropertyOptional({ description: 'ID da sprint de destino para migração' })
    @IsUUID()
    @IsOptional()
    targetSprintId?: string;
}
