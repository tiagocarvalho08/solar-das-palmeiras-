import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';

export enum Order {
    ASC = 'ASC',
    DESC = 'DESC',
}

export class PaginationDto {
    @ApiPropertyOptional({ minimum: 1, default: 1 })
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @IsOptional()
    page?: number = 1;

    @ApiPropertyOptional({ minimum: 1, maximum: 50, default: 10 })
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @IsOptional()
    limit?: number = 10;

    @ApiPropertyOptional({ description: 'Sort field' })
    @IsString()
    @IsOptional()
    sort?: string;

    @ApiPropertyOptional({ enum: Order, default: Order.ASC })
    @IsEnum(Order)
    @IsOptional()
    order?: Order = Order.ASC;

    @ApiPropertyOptional({ description: 'Simple search query' })
    @IsString()
    @IsOptional()
    q?: string;

    /**
     * Captures flexible filters like ?age[gte]=18&name[contains]=Silva
     * Not decorated with validator because it's dynamic
     */
    filters?: Record<string, any>;
}
