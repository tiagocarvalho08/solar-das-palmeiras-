import { IsEnum, IsNotEmpty, IsUUID, IsObject, IsBoolean, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { AutomationType } from '../entities/lane-automation.entity';

export class CreateLaneAutomationDto {
    @ApiProperty()
    @IsOptional()
    @IsUUID()
    laneId: string;

    @ApiProperty({ enum: AutomationType })
    @IsEnum(AutomationType)
    type: AutomationType;

    @ApiProperty()
    @IsObject()
    config: any;
}
