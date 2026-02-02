import { PartialType } from '@nestjs/mapped-types';
import { CreateCardDto } from './create-card.dto';
import { IsOptional, IsUUID, IsString, IsInt } from 'class-validator';

export class UpdateCardDto extends PartialType(CreateCardDto) {
    @IsUUID()
    @IsOptional()
    laneId?: string;

    @IsString()
    @IsOptional()
    status?: string;

    @IsInt()
    @IsOptional()
    order?: number;
}
