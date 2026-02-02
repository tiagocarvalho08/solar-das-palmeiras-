import { IsObject, IsBoolean, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateLaneAutomationDto {
    @ApiProperty({ required: false })
    @IsObject()
    @IsOptional()
    config?: any;

    @ApiProperty({ required: false })
    @IsBoolean()
    @IsOptional()
    isActive?: boolean;
}
