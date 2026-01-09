import { IsString, IsNotEmpty, IsOptional } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ChangePasswordDto {
    @ApiProperty({ description: 'Senha atual (obrigatória para troca feita pelo próprio usuário)', required: false, example: 'OldPassword123' })
    @IsString()
    @IsOptional()
    currentPassword?: string;

    @ApiProperty({ description: 'Nova senha desejada', example: 'NewStrongPassword456!' })
    @IsString()
    @IsNotEmpty()
    newPassword: string;
}
