import { ApiProperty } from '@nestjs/swagger';

export class MenuItem {
    @ApiProperty({ description: 'ID único do item de menu' })
    id?: string;
    @ApiProperty({ description: 'Rótulo exibido no menu' })
    label: string;
    @ApiProperty({ description: 'Rota de navegação' })
    path: string;
    @ApiProperty({ description: 'Nome do ícone (Lucide)' })
    icon: string;
    @ApiProperty({ description: 'Ordem de exibição' })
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
    @ApiProperty({ description: 'URL do logotipo' })
    logoUrl?: string; // Optional
    @ApiProperty({ description: 'Ambientes permitidos para teste de API' })
    allowedApiTestEnvironments?: string[];
    @ApiProperty({ description: 'Itens de menu personalizados', type: [MenuItem] })
    menuItems: MenuItem[];
}

export class UpdateSettingsDto {
    @ApiProperty({ description: 'Título da aplicação', required: false })
    title?: string;
    @ApiProperty({ description: 'Cor primária (Hex)', required: false })
    primaryColor?: string;
    @ApiProperty({ description: 'Cor de fundo de inputs', required: false })
    inputBackgroundColor?: string;
    @ApiProperty({ description: 'Cor terciária', required: false })
    tertiaryColor?: string;
    @ApiProperty({ description: 'Cor secundária', required: false })
    secondaryColor?: string; // New field
    @ApiProperty({ description: 'Fonte do título', required: false })
    titleFontFamily?: string;
    @ApiProperty({ description: 'Tamanho da fonte do título', required: false })
    titleFontSize?: string;
    @ApiProperty({ description: 'Fonte do subtítulo', required: false })
    subtitleFontFamily?: string;
    @ApiProperty({ description: 'Tamanho da fonte do subtítulo', required: false })
    subtitleFontSize?: string;
    @ApiProperty({ description: 'Fonte geral', required: false })
    generalFontFamily?: string; // New field
    @ApiProperty({ description: 'Tamanho da fonte geral', required: false })
    generalFontSize?: string;   // New field
    @ApiProperty({ description: 'Cor do texto principal', required: false })
    mainTextColor?: string;
    @ApiProperty({ description: 'Cor do texto secundário', required: false })
    secondaryTextColor?: string;
    @ApiProperty({ description: 'URL do logotipo', required: false })
    logoUrl?: string;
    @ApiProperty({ description: 'Ambientes permitidos para teste de API', required: false })
    allowedApiTestEnvironments?: string[];
    @ApiProperty({ description: 'Itens de menu personalizados', type: [MenuItem], required: false })
    menuItems?: MenuItem[];
}
