import { IsEnum, IsNotEmpty, IsString } from 'class-validator';
import { PositionItemType } from '../entities/position-item.entity';
import { ApiProperty } from '@nestjs/swagger';

export class CreatePositionItemDto {
    @ApiProperty({ description: 'Tipo do item (Responsabilidade, Requisito, etc)', enum: PositionItemType })
    @IsEnum(PositionItemType)
    @IsNotEmpty()
    type: PositionItemType;

    @ApiProperty({ description: 'Conteúdo do item' })
    @IsString()
    @IsNotEmpty()
    content: string;
}
