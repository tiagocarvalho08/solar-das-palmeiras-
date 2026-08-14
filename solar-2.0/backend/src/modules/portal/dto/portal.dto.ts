import { IsString, IsEnum, IsOptional, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { PortalPageStatus } from '../entities/portal-page.entity';
import { PortalFieldType } from '../entities/portal-field.entity';

export class PortalFieldDto {
    @IsString()
    field_key: string;

    @IsEnum(PortalFieldType)
    field_type: PortalFieldType;

    @IsOptional()
    @IsString()
    text_value?: string;

    @IsOptional()
    @IsString()
    image_id?: string;
}

export class PortalSessionDto {
    @IsOptional()
    @IsString()
    id?: string;

    @IsString()
    session_type: string;

    @IsOptional()
    @IsString()
    anchor_id?: string;

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => PortalFieldDto)
    fields: PortalFieldDto[];
}

export class CreatePortalPageDto {
    @IsString()
    slug: string;

    @IsString()
    title: string;

    @IsOptional()
    is_public?: boolean;
}

export class UpdatePortalPageDto {
    @IsOptional()
    @IsString()
    title?: string;

    @IsOptional()
    @IsString()
    slug?: string;

    @IsOptional()
    @IsEnum(PortalPageStatus)
    status?: PortalPageStatus;

    @IsOptional()
    is_public?: boolean;

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => PortalSessionDto)
    sessions: PortalSessionDto[];
}
