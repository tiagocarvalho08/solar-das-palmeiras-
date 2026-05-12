import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class RegisterParticipantDto {
    @IsString()
    @IsNotEmpty()
    name: string;

    @IsEmail()
    @IsNotEmpty()
    email: string;

    @IsString()
    @IsOptional()
    phone?: string;

    @IsString()
    @IsOptional()
    department?: string;

    @IsString()
    @IsOptional()
    role?: string;
}
