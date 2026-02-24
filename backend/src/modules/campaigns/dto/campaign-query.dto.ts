import { IsOptional, IsString, IsEnum } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { PaginationDto } from '../../../common/dto/pagination.dto';
import { CampaignStatus } from '../campaign-status.enum';

export class CampaignQueryDto extends PaginationDto {
    @ApiProperty({ description: 'Filtro por nome ou descrição', required: false })
    @IsString()
    @IsOptional()
    declare q?: string;

    @ApiProperty({ description: 'Filtro por status', enum: CampaignStatus, required: false })
    @IsEnum(CampaignStatus)
    @IsOptional()
    status?: CampaignStatus;
}
