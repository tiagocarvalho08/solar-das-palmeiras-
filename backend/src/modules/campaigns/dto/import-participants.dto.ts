import { IsString, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ImportParticipantsDto {
    @ApiProperty({ description: 'ID da campanha' })
    @IsUUID()
    campaignId: string;
}
