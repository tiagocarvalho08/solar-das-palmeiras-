import { IsString, IsNotEmpty, IsOptional, IsInt, IsBoolean, IsDateString, IsUUID } from 'class-validator';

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

    @IsInt()
    @IsOptional()
    order?: number;
}
