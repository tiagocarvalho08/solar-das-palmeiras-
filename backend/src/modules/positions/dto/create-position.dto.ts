import { IsBoolean, IsDateString, IsEnum, IsInt, IsNotEmpty, IsNumber, IsOptional, IsString, IsUUID, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { CreatePositionItemDto } from './create-position-item.dto';
import { PositionStatus } from '../entities/position.entity';

export class CreatePositionDto {
    @IsString()
    @IsNotEmpty()
    name: string;

    @IsString()
    @IsOptional()
    description?: string;

    @IsString()
    @IsOptional()
    jobFamily?: string;

    @IsString()
    @IsOptional()
    careerTrack?: string;

    @IsString()
    @IsOptional()
    level?: string;

    @IsString()
    @IsOptional()
    seniority?: string;

    @IsString()
    @IsOptional()
    scope?: string;

    @IsString()
    @IsOptional()
    autonomyDegree?: string;

    @IsString()
    @IsOptional()
    decisionMakingDegree?: string;

    @IsString()
    @IsOptional()
    progressionCriteria?: string;

    @IsString()
    @IsOptional()
    evaluationCriteria?: string;

    @IsString()
    @IsOptional()
    deliveryExpectations?: string;

    @IsString()
    @IsOptional()
    minExperience?: string;

    @IsBoolean()
    @IsOptional()
    isPromotionEligible?: boolean;

    @IsDateString() // Validates YYYY-MM-DD
    @IsNotEmpty()
    validFrom: string;

    @IsDateString()
    @IsOptional()
    validTo?: string;

    @IsEnum(PositionStatus)
    @IsOptional()
    status?: PositionStatus;

    @IsInt()
    @Min(1)
    @IsOptional()
    workloadHoursDaily?: number;

    @IsUUID()
    @IsOptional()
    organizationalUnitId?: string;

    @IsUUID()
    @IsOptional()
    previousPositionId?: string;

    @IsUUID()
    @IsOptional()
    nextPositionId?: string;

    @IsOptional()
    @ValidateNested({ each: true })
    @Type(() => CreatePositionItemDto)
    items?: CreatePositionItemDto[];
}
