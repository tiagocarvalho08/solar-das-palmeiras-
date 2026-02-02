import { IsUUID, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AddMemberDto {
    @ApiProperty({ description: 'ID do usuário a ser adicionado', example: 'uuid-do-usuario' })
    @IsUUID()
    @IsNotEmpty()
    userId: string;
}
