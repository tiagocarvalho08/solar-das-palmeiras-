import { IsArray, ValidateNested, IsString, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

class LaneOrderItem {
    @ApiProperty({ description: 'ID da raia' })
    @IsString()
    id: string;

    @ApiProperty({ description: 'Nova ordem' })
    @IsInt()
    @Min(0)
    order: number;
}

export class ReorderLanesDto {
    @ApiProperty({ description: 'Lista de raias com novas ordens', type: [LaneOrderItem] })
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => LaneOrderItem)
    lanes: LaneOrderItem[];
}
