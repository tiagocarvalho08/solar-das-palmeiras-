import { IsString, IsNotEmpty, IsOptional, IsInt, IsBoolean, IsDateString, IsUUID } from 'class-validator';
import { Transform } from 'class-transformer';

export class CreateCardDto {
    @IsString()
    @IsNotEmpty()
    title: string;

    @IsString()
    @IsOptional()
    description?: string;

    @IsDateString()
    @IsOptional()
    targetDate?: string;

    @IsString()
    @IsOptional()
    status?: string;

    @IsInt()
    @IsOptional()
    points?: number;

    @IsBoolean()
    @IsOptional()
    isCommunity?: boolean;

    @IsUUID()
    @IsOptional()
    assigneeId?: string;

    @IsUUID()
    @IsOptional()
    @Transform(({ value }) => value || undefined)
    typeId?: string;

    @IsUUID()
    @IsOptional()
    @Transform(({ value }) => value || undefined)
    parentId?: string;


    @IsInt()
    @IsOptional()
    order?: number;
}
