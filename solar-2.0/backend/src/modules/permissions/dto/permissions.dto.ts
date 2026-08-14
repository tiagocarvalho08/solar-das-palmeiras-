import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsOptional, IsUUID, IsDateString } from 'class-validator';

export class RequestPermissionDto {
    @ApiProperty({ description: 'ID da permissão solicitada' })
    @IsString()
    @IsNotEmpty()
    permissionId: string;

    @ApiProperty({ description: 'Justificativa para a solicitação' })
    @IsString()
    @IsNotEmpty()
    justification: string;

    @ApiProperty({ description: 'Data de expiração (para acesso temporário)', required: false })
    @IsOptional()
    @IsDateString()
    expiresAt?: Date;
}

export class ApprovalDto {
    @ApiProperty({ description: 'ID do aprovador', required: false })
    @IsOptional()
    @IsUUID()
    approverId?: string;

    @ApiProperty({ description: 'Senha do aprovador (se configurado para exigir)', required: false })
    @IsOptional()
    @IsString()
    password?: string;

    @ApiProperty({ description: 'Data de expiração definida pelo aprovador', required: false })
    @IsOptional()
    @IsDateString()
    expiresAt?: Date;
}

export class DenialDto extends ApprovalDto {
    @ApiProperty({ description: 'Motivo da negação' })
    @IsString()
    @IsNotEmpty()
    reason: string;
}

export class PermissionSettingDto {
    @ApiProperty({ description: 'Chave da configuração' })
    @IsString()
    @IsNotEmpty()
    key: string;

    @ApiProperty({ description: 'Valor da configuração' })
    @IsString()
    @IsNotEmpty()
    value: string;
}
