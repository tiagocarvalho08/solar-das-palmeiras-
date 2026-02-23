import { IsString, IsNotEmpty, IsOptional, IsEnum, IsArray, IsUUID } from 'class-validator';
import { PermissionGroupStatus } from '../entities/permission-group.entity';
import { ApiProperty } from '@nestjs/swagger';

export class CreatePermissionGroupDto {
    @ApiProperty({ description: 'Nome do grupo', example: 'Administradores' })
    @IsString()
    @IsNotEmpty()
    name: string;

    @ApiProperty({ description: 'Descrição do grupo', example: 'Grupo com permissões totais', required: false })
    @IsString()
    @IsOptional()
    description?: string;

    @ApiProperty({ description: 'Status do grupo', enum: PermissionGroupStatus, default: PermissionGroupStatus.ACTIVE })
    @IsEnum(PermissionGroupStatus)
    @IsNotEmpty()
    status: PermissionGroupStatus;
}

export class UpdatePermissionGroupDto {
    @ApiProperty({ description: 'Nome do grupo', example: 'Administradores', required: false })
    @IsString()
    @IsOptional()
    name?: string;

    @ApiProperty({ description: 'Descrição do grupo', example: 'Grupo com permissões totais', required: false })
    @IsString()
    @IsOptional()
    description?: string;

    @ApiProperty({ description: 'Status do grupo', enum: PermissionGroupStatus, required: false })
    @IsEnum(PermissionGroupStatus)
    @IsOptional()
    status?: PermissionGroupStatus;
}

export class AddPermissionsToGroupDto {
    @ApiProperty({ description: 'Lista de IDs de permissões', example: ['users_view', 'users_edit'] })
    @IsArray()
    @IsString({ each: true })
    permissionIds: string[];
}

export class AssignGroupsToUserDto {
    @ApiProperty({ description: 'Lista de IDs de grupos de permissões', example: ['uuid-1', 'uuid-2'] })
    @IsArray()
    @IsUUID('4', { each: true })
    groupIds: string[];
}
