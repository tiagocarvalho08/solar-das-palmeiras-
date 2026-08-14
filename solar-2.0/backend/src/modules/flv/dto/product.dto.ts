import { IsString, IsNotEmpty, IsUUID, IsNumber, IsOptional, Min } from 'class-validator';

export class CreateProductDto {
    @IsString()
    @IsNotEmpty()
    name: string;

    @IsUUID()
    @IsNotEmpty()
    categoryId: string;

    @IsString()
    @IsNotEmpty()
    unit: string;

    @IsNumber()
    @Min(0.01)
    boxWeight: number;

    @IsString()
    @IsOptional()
    photoUrl?: string;

    @IsNumber()
    @Min(1)
    minMultiple: number;
}

export class UpdateProductDto {
    @IsString()
    @IsNotEmpty()
    name: string;

    @IsUUID()
    @IsNotEmpty()
    categoryId: string;

    @IsString()
    @IsNotEmpty()
    unit: string;

    @IsNumber()
    @Min(0.01)
    boxWeight: number;

    @IsString()
    @IsOptional()
    photoUrl?: string;

    @IsNumber()
    @Min(1)
    minMultiple: number;
}

export class CreateCategoryDto {
    @IsString()
    @IsNotEmpty()
    name: string;

    @IsString()
    @IsOptional()
    color?: string;
}
