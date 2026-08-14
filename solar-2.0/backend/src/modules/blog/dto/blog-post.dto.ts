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

    @ApiPropertyOptional({ description: 'URL da foto de capa' })
    @IsString()
    @IsOptional()
    coverImage?: string;

    @ApiPropertyOptional({ description: 'Indica se é uma postagem em destaque' })
    @IsBoolean()
    @IsOptional()
    isFeatured?: boolean;

    @ApiPropertyOptional({ description: 'Item de menu / Categoria para navegação' })
    @IsString()
    @IsOptional()
    @MaxLength(100)
    menuItem?: string;

    @ApiPropertyOptional({ description: 'Indica se a postagem está ativa', default: true })
    @IsBoolean()
    @IsOptional()
    isActive?: boolean;

    @ApiPropertyOptional({ description: 'Data programada para publicação' })
    @IsDateString()
    @IsOptional()
    publishedAt?: Date;

    @ApiPropertyOptional({ description: 'Data de exibição editorial' })
    @IsDateString()
    @IsOptional()
    displayDate?: Date;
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

    @IsString()
    @IsOptional()
    coverImage?: string;

    @IsBoolean()
    @IsOptional()
    isFeatured?: boolean;

    @IsString()
    @IsOptional()
    @MaxLength(100)
    menuItem?: string;

    @IsBoolean()
    @IsOptional()
    isActive?: boolean;

    @IsDateString()
    @IsOptional()
    publishedAt?: Date;

    @IsDateString()
    @IsOptional()
    displayDate?: Date;
}
