import { IsBoolean, IsOptional } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class CloseSprintDto {
    @ApiPropertyOptional({ description: 'Migrar cards pendentes para a próxima sprint', default: false })
    @IsBoolean()
    @IsOptional()
    migrateCards?: boolean = false;
}
