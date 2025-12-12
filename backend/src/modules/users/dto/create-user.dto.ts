import { IsString, IsEmail, IsNotEmpty, IsOptional, IsEnum, IsBoolean, IsDateString, IsUUID, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { UserStatus } from '../user.entity';

export class CreateUserDto {
    // --- Personal Data ---
    @IsString()
    @IsNotEmpty()
    fullName: string;

    @IsString()
    @IsNotEmpty()
    preferredName: string;

    @IsEmail()
    @IsNotEmpty()
    personalEmail: string;

    @IsString()
    @IsNotEmpty()
    primaryPhone: string;

    @IsEmail()
    @IsOptional()
    corporateEmail?: string;

    @IsString()
    @IsOptional()
    secondaryPhone?: string;

    @IsString()
    @IsOptional()
    documentId?: string;

    @IsDateString()
    @IsOptional()
    dateOfBirth?: string;

    @IsString()
    @IsOptional()
    locale?: string;

    @IsString()
    @IsOptional()
    timezone?: string;

    // --- Security ---
    @IsString()
    @IsNotEmpty()
    username: string;

    @IsString()
    @IsNotEmpty()
    password: string;

    @IsBoolean()
    @IsOptional()
    forcePasswordReset?: boolean;

    // --- Privacy ---
    @IsBoolean()
    @IsOptional()
    allowProfileVisibility?: boolean;

    @IsBoolean()
    @IsOptional()
    allowEmailNotifications?: boolean;

    @IsBoolean()
    @IsOptional()
    allowMarketingEmails?: boolean;

    // --- Organizational ---
    @IsUUID()
    @IsNotEmpty()
    organizationalUnitId: string;

    @IsString()
    @IsOptional()
    employeeCode?: string;

    @IsString()
    @IsOptional()
    jobTitle?: string;

    @IsUUID()
    @IsOptional()
    managerUserId?: string;

    @IsEnum(UserStatus)
    @IsNotEmpty()
    status: UserStatus;

    // --- Social ---
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreateSocialLinkDto)
    @IsOptional()
    socialLinks?: CreateSocialLinkDto[];

    // --- Bio ---
    @IsString()
    @IsOptional()
    bio?: string;

    @IsString()
    @IsOptional()
    @IsString()
    @IsOptional()
    headline?: string;
}

export class CreateSocialLinkDto {
    @IsUUID()
    @IsOptional()
    id?: string;

    @IsString()
    @IsNotEmpty()
    network: string;

    @IsString()
    @IsNotEmpty()
    url: string;
}
