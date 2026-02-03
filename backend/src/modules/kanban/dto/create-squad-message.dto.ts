import { IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateSquadMessageDto {
    @ApiProperty()
    @IsString()
    @IsNotEmpty()
    content: string;

    @ApiProperty()
    @IsUUID()
    squadId: string;

    @ApiProperty({ required: false })
    @IsUUID()
    @IsOptional()
    parentMessageId?: string;

    @ApiProperty({ required: false })
    @IsUUID()
    @IsOptional()
    sprintId?: string;
}
