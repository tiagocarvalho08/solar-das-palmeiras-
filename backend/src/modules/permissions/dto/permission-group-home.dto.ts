import { IsString, IsNotEmpty, IsInt, IsUUID, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class UpdatePermissionGroupHomeItemDto {
    @ApiProperty()
    @IsUUID()
    @IsNotEmpty()
    groupId: string;

    @ApiProperty()
    @IsString()
    @IsNotEmpty()
    homePath: string;

    @ApiProperty()
    @IsInt()
    priority: number;
}

export class UpdatePermissionGroupHomeDto {
    @ApiProperty({ type: [UpdatePermissionGroupHomeItemDto] })
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => UpdatePermissionGroupHomeItemDto)
    items: UpdatePermissionGroupHomeItemDto[];
}
