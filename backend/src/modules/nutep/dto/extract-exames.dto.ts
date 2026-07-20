import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class ExtractExamesDto {
    @ApiProperty({
        description: 'Lista de imagens dos laudos laboratoriais codificadas em Base64 (alternativa ao envio multipart/form-data)',
        type: [String],
        example: ['data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD...'],
        required: false,
    })
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    @IsNotEmpty({ each: true })
    images?: string[];
}
