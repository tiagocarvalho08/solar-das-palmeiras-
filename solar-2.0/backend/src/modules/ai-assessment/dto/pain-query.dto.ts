import { IsOptional, IsString } from 'class-validator';

export class PainQueryDto {
    @IsOptional()
    @IsString()
    search?: string;

    @IsOptional()
    page?: number;

    @IsOptional()
    limit?: number;
}
