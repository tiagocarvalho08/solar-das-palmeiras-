import { IsString, IsNotEmpty, IsOptional } from 'class-validator';

export class ChangePasswordDto {
    @IsString()
    @IsOptional()
    currentPassword?: string;

    @IsString()
    @IsNotEmpty()
    newPassword: string;
}
