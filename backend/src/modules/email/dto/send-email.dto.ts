import { IsString, IsNotEmpty, IsEmail, IsOptional, IsObject } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SendEmailDto {
    @ApiProperty()
    @IsEmail()
    to: string;

    @ApiProperty()
    @IsString()
    @IsNotEmpty()
    subject: string;

    @ApiProperty({ description: 'Key of the template to use', required: false })
    @IsString()
    @IsOptional()
    templateKey?: string;

    @ApiProperty({ required: false })
    @IsObject()
    @IsOptional()
    context?: any;
}
