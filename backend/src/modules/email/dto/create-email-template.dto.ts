import { IsString, IsNotEmpty, IsBoolean, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateEmailTemplateDto {
    @ApiProperty()
    @IsString()
    @IsNotEmpty()
    name: string;

    @ApiProperty()
    @IsString()
    @IsNotEmpty()
    subject: string;

    @ApiProperty()
    @IsString()
    @IsNotEmpty()
    body: string;

    @ApiProperty({ required: false })
    @IsString()
    @IsOptional()
    language?: string;

    @ApiProperty({ required: false, default: true })
    @IsBoolean()
    @IsOptional()
    active?: boolean;

    @ApiProperty({ required: false })
    @IsString()
    @IsOptional()
    headerId?: string;

    @ApiProperty({ required: false })
    @IsString()
    @IsOptional()
    footerId?: string;
}
