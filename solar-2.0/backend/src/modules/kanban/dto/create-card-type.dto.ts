import { IsString, IsNotEmpty, IsUUID, IsHexColor, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateCardTypeDto {
    @ApiProperty({ description: 'Name of the card type', example: 'Bug' })
    @IsString()
    @IsNotEmpty()
    @Length(1, 100)
    name: string;

    @ApiProperty({ description: 'Color of the card type (Hex)', example: '#FF0000' })
    @IsString()
    @IsNotEmpty()
    @IsHexColor()
    color: string;

    @ApiProperty({ description: 'Squad ID this type belongs to' })
    @IsUUID()
    @IsNotEmpty()
    squadId: string;
}
