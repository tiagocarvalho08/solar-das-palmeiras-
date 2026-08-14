import { IsString, IsNotEmpty, Length } from 'class-validator';

export class CreateStoreDto {
    @IsString()
    @IsNotEmpty()
    @Length(1, 50)
    code: string;

    @IsString()
    @IsNotEmpty()
    name: string;

    @IsString()
    @IsNotEmpty()
    region: string;

    @IsString()
    @IsNotEmpty()
    cd: string;

    @IsString()
    @IsNotEmpty()
    manager: string;
}

export class UpdateStoreDto {
    @IsString()
    @IsNotEmpty()
    name: string;

    @IsString()
    @IsNotEmpty()
    region: string;

    @IsString()
    @IsNotEmpty()
    cd: string;

    @IsString()
    @IsNotEmpty()
    manager: string;
}
