import { IsString, IsNotEmpty, IsOptional, IsBoolean, IsDateString, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateBlogPostDto {
    @ApiProperty({ description: 'Título da postagem' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(255)
    title: string;

    @ApiProperty({ description: 'Slug único da postagem' })
    @IsString()
    @IsNotEmpty()
    @MaxLength(255)
    slug: string;

    @ApiProperty({ description: 'Conteúdo da postagem (HTML ou Markdown)' })
    @IsString()
    @IsNotEmpty()
    content: string;

    @ApiPropertyOptional({ description: 'Resumo da postagem' })
    @IsString()
    @IsOptional()
    @MaxLength(1000)
    summary?: string;

    @ApiPropertyOptional({ description: 'Indica se a postagem está ativa', default: true })
    @IsBoolean()
    @IsOptional()
    isActive?: boolean;

    @ApiPropertyOptional({ description: 'Data programada para publicação' })
    @IsDateString()
    @IsOptional()
    publishedAt?: Date;
}

export class UpdateBlogPostDto {
    @IsString()
    @IsOptional()
    @MaxLength(255)
    title?: string;

    @IsString()
    @IsOptional()
    @MaxLength(255)
    slug?: string;

    @IsString()
    @IsOptional()
    content?: string;

    @IsString()
    @IsOptional()
    @MaxLength(1000)
    summary?: string;

    @IsBoolean()
    @IsOptional()
    isActive?: boolean;

    @IsDateString()
    @IsOptional()
    publishedAt?: Date;
}
