import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsInt, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateMenuGroupItemDto {
    @ApiProperty({ description: 'Rótulo exibido no menu' })
    @IsString()
    @IsNotEmpty()
    label: string;

    @ApiProperty({ description: 'Caminho/Rota do menu' })
    @IsString()
    @IsNotEmpty()
    path: string;

    @ApiProperty({ description: 'Nome do ícone correspondente' })
    @IsString()
    @IsNotEmpty()
    icon: string;

    @ApiProperty({ description: 'Ordem de exibição do item', required: false, default: 0 })
    @IsInt()
    @IsOptional()
    order?: number;
}

export class SaveMenuGroupMenuDto {
    @ApiProperty({ description: 'Lista ordenada de itens de menu do grupo', type: [CreateMenuGroupItemDto] })
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreateMenuGroupItemDto)
    items: CreateMenuGroupItemDto[];
}
