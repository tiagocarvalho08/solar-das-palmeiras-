import { IsEnum, IsNotEmpty, IsString } from 'class-validator';
import { PositionItemType } from '../entities/position-item.entity';

export class CreatePositionItemDto {
    @IsEnum(PositionItemType)
    @IsNotEmpty()
    type: PositionItemType;

    @IsString()
    @IsNotEmpty()
    content: string;
}
