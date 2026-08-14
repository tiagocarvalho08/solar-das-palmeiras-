import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsOptional, IsNumber, IsHexColor, IsUrl, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class MenuItem {
    @ApiProperty({ description: 'ID único do item de menu' })
    @IsOptional()
    @IsString()
    id?: string;

    @ApiProperty({ description: 'Rótulo exibido no menu' })
    @IsString()
    label: string;

    @ApiProperty({ description: 'Rota de navegação' })
    @IsString()
    path: string;

    @ApiProperty({ description: 'Nome do ícone (Lucide)' })
    @IsString()
    icon: string;

    @ApiProperty({ description: 'Ordem de exibição' })
    @IsOptional()
    @IsNumber()
    order?: number;
}

export class SystemSettings {
    @ApiProperty({ description: 'Título da aplicação' })
    title: string;
    @ApiProperty({ description: 'Cor primária (Hex)' })
    primaryColor: string;
    @ApiProperty({ description: 'Cor de fundo de inputs' })
    inputBackgroundColor?: string;
    @ApiProperty({ description: 'Cor terciária' })
    tertiaryColor?: string;
    @ApiProperty({ description: 'Cor secundária' })
    secondaryColor?: string; // New field
    @ApiProperty({ description: 'Cor da topbar' })
    topbarColor?: string;
    @ApiProperty({ description: 'Fonte do título' })
    titleFontFamily?: string;
    @ApiProperty({ description: 'Tamanho da fonte do título' })
    titleFontSize?: string;
    @ApiProperty({ description: 'Fonte do subtítulo' })
    subtitleFontFamily?: string;
    @ApiProperty({ description: 'Tamanho da fonte do subtítulo' })
    subtitleFontSize?: string;
    @ApiProperty({ description: 'Fonte geral' })
    generalFontFamily?: string; // New field
    @ApiProperty({ description: 'Tamanho da fonte geral' })
    generalFontSize?: string;   // New field
    @ApiProperty({ description: 'Cor do texto principal' })
    mainTextColor?: string;
    @ApiProperty({ description: 'Cor do texto secundário' })
    secondaryTextColor?: string;
    @ApiProperty({ description: 'Cor de fundo da plataforma' })
    backgroundColor?: string;
    @ApiProperty({ description: 'Cor do texto das Sections' })
    sectionTextColor?: string;
    @ApiProperty({ description: 'Cor do header das Sections' })
    sectionHeaderColor?: string;
    @ApiProperty({ description: 'URL do logotipo' })
    logoUrl?: string; // Optional
    @ApiProperty({ description: 'Ambientes permitidos para teste de API' })
    allowedApiTestEnvironments?: string[];
    @ApiProperty({ description: 'Itens de menu personalizados', type: [MenuItem] })
    menuItems: MenuItem[];

    @ApiProperty({ description: 'Diretório padrão de imagens' })
    imagesDirectory?: string;

    @ApiProperty({ description: 'Versão da página de login' })
    loginPageVersion: string;

    @ApiProperty({ description: 'Diretório das imagens do login' })
    loginImagesDir?: string;
}

export class UpdateSettingsDto {
    @ApiProperty({ description: 'Título da aplicação', required: false })
    @IsOptional()
    @IsString()
    title?: string;

    @ApiProperty({ description: 'Cor primária (Hex)', required: false })
    @IsOptional()
    @IsString()
    primaryColor?: string;

    @ApiProperty({ description: 'Cor de fundo de inputs', required: false })
    @IsOptional()
    @IsString()
    inputBackgroundColor?: string;

    @ApiProperty({ description: 'Cor terciária', required: false })
    @IsOptional()
    @IsString()
    tertiaryColor?: string;

    @ApiProperty({ description: 'Cor secundária', required: false })
    @IsOptional()
    @IsString()
    secondaryColor?: string;

    @ApiProperty({ description: 'Cor da topbar', required: false })
    @IsOptional()
    @IsString()
    topbarColor?: string;

    @ApiProperty({ description: 'Fonte do título', required: false })
    @IsOptional()
    @IsString()
    titleFontFamily?: string;

    @ApiProperty({ description: 'Tamanho da fonte do título', required: false })
    @IsOptional()
    @IsString()
    titleFontSize?: string;

    @ApiProperty({ description: 'Fonte do subtítulo', required: false })
    @IsOptional()
    @IsString()
    subtitleFontFamily?: string;

    @ApiProperty({ description: 'Tamanho da fonte do subtítulo', required: false })
    @IsOptional()
    @IsString()
    subtitleFontSize?: string;

    @ApiProperty({ description: 'Fonte geral', required: false })
    @IsOptional()
    @IsString()
    generalFontFamily?: string;

    @ApiProperty({ description: 'Tamanho da fonte geral', required: false })
    @IsOptional()
    @IsString()
    generalFontSize?: string;

    @ApiProperty({ description: 'Cor do texto principal', required: false })
    @IsOptional()
    @IsString()
    mainTextColor?: string;

    @ApiProperty({ description: 'Cor do texto secundário', required: false })
    @IsOptional()
    @IsString()
    secondaryTextColor?: string;

    @ApiProperty({ description: 'Cor de fundo da plataforma', required: false })
    @IsOptional()
    @IsString()
    backgroundColor?: string;

    @ApiProperty({ description: 'Cor do texto das Sections', required: false })
    @IsOptional()
    @IsString()
    sectionTextColor?: string;

    @ApiProperty({ description: 'Cor do header das Sections', required: false })
    @IsOptional()
    @IsString()
    sectionHeaderColor?: string;

    @ApiProperty({ description: 'URL do logotipo', required: false })
    @IsOptional()
    @IsString()
    logoUrl?: string;

    @ApiProperty({ description: 'Ambientes permitidos para teste de API', required: false })
    @IsOptional()
    @IsArray()
    @IsString({ each: true })
    allowedApiTestEnvironments?: string[];

    @ApiProperty({ description: 'Itens de menu personalizados', type: [MenuItem], required: false })
    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => MenuItem)
    menuItems?: MenuItem[];

    @ApiProperty({ description: 'Diretório padrão de imagens', required: false })
    @IsOptional()
    @IsString()
    imagesDirectory?: string;

    @ApiProperty({ description: 'Versão da página de login (V1 ou V2)', required: false })
    @IsOptional()
    @IsString()
    loginPageVersion?: string;

    @ApiProperty({ description: 'Diretório das imagens do login', required: false })
    @IsOptional()
    @IsString()
    loginImagesDir?: string;
}
