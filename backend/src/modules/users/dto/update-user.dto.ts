import { PartialType, ApiProperty } from '@nestjs/swagger';
import { CreateUserDto } from './create-user.dto';
import { IsOptional, IsString } from 'class-validator';

export class UpdateUserDto extends PartialType(CreateUserDto) {
    @ApiProperty({ description: 'Nova senha do usuário (opcional para atualização)', example: 'NewStrongPass123!', required: false })
    @IsOptional()
    @IsString()
    password?: string;
}
