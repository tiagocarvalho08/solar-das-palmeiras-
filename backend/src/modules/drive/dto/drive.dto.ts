import { IsString, IsOptional, IsEnum, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { AccessType } from '../entities/drive-file.entity';
import { Transform } from 'class-transformer';

export class CreateDriveFileDto {
    @ApiProperty({ description: 'Nome do arquivo' })
    @IsString()
    name: string;

    @ApiProperty({ description: 'Descrição do arquivo', required: false })
    @IsString()
    @IsOptional()
    description?: string;

    @ApiProperty({ description: 'Tipo de acesso', enum: AccessType, default: AccessType.RESTRICTED })
    @IsEnum(AccessType)
    @IsOptional()
    access_type?: AccessType = AccessType.RESTRICTED;

    @ApiProperty({ description: 'Módulo de origem', required: false })
    @IsString()
    @IsOptional()
    origin_module?: string;
}

export class UploadVersionDto {
    @ApiProperty({ description: 'Descrição da versão', required: false })
    @IsString()
    @IsOptional()
    description?: string;

    @ApiProperty({ description: 'Módulo que adicionou a versão', required: false })
    @IsString()
    @IsOptional()
    adding_module?: string;
}

export class UpdateDriveFileDto {
    @ApiProperty({ description: 'Nome do arquivo', required: false })
    @IsString()
    @IsOptional()
    name?: string;

    @ApiProperty({ description: 'Descrição do arquivo', required: false })
    @IsString()
    @IsOptional()
    description?: string;

    @ApiProperty({ description: 'Tipo de acesso', enum: AccessType, required: false })
    @IsEnum(AccessType)
    @IsOptional()
    access_type?: AccessType;

    @ApiProperty({ description: 'Status ativo/inativo', required: false })
    @IsOptional()
    @Transform(({ value }) => value === 'true' || value === true)
    active?: boolean;

    @ApiProperty({ description: 'Metadados dinâmicos (JSON)', required: false })
    @IsOptional()
    metadata?: any;
}
