import { IsString, IsEmail, IsNotEmpty, IsOptional, IsEnum, IsBoolean, IsDateString, IsUUID, IsArray, ValidateNested } from 'class-validator';
import { Type, Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { UserStatus } from '../user.entity';

export class CreateUserDto {
    // --- Personal Data ---
    @ApiProperty({ description: 'Nome completo do usuário', example: 'João Silva' })
    @IsString()
    @IsNotEmpty()
    fullName: string;

    @ApiProperty({ description: 'Nome preferido ou apelido', example: 'João' })
    @IsString()
    @IsNotEmpty()
    preferredName: string;

    @ApiProperty({ description: 'E-mail pessoal para contato', example: 'joao.silva@gmail.com' })
    @IsEmail()
    @IsNotEmpty()
    personalEmail: string;

    @ApiProperty({ description: 'Telefone principal/celular', example: '+55 11 99999-9999' })
    @IsString()
    @IsNotEmpty()
    primaryPhone: string;

    @ApiProperty({ description: 'E-mail corporativo', example: 'joao.silva@empresa.com', required: false })
    @IsEmail()
    @IsOptional()
    corporateEmail?: string;

    @ApiProperty({ description: 'Telefone secundário ou fixo', example: '+55 11 4444-4444', required: false })
    @IsString()
    @IsOptional()
    secondaryPhone?: string;

    @ApiProperty({ description: 'Documento de identificação (CPF/RG)', example: '123.456.789-00', required: false })
    @IsString()
    @IsOptional()
    documentId?: string;

    @ApiProperty({ description: 'Data de nascimento no formato ISO', example: '1990-05-15', required: false })
    @IsDateString()
    @IsOptional()
    dateOfBirth?: string;

    @ApiProperty({ description: 'Idioma preferido (ex: pt-BR, en-US)', example: 'pt-BR', required: false, default: 'pt-BR' })
    @IsString()
    @IsOptional()
    locale?: string;

    @ApiProperty({ description: 'Fuso horário do usuário', example: 'America/Sao_Paulo', required: false, default: 'America/Sao_Paulo' })
    @IsString()
    @IsOptional()
    timezone?: string;

    // --- Security ---
    @ApiProperty({ description: 'Nome de usuário para login', example: 'joao.silva' })
    @IsString()
    @IsNotEmpty()
    username: string;

    @ApiProperty({ description: 'Senha de acesso (mínimo 8 caracteres)', example: 'StrongPass123!' })
    @IsString()
    @IsNotEmpty()
    password: string;

    @ApiProperty({ description: 'Forçar troca de senha no próximo login', example: false, required: false, default: false })
    @IsBoolean()
    @IsOptional()
    forcePasswordReset?: boolean;

    // --- Privacy ---
    @ApiProperty({ description: 'Permitir que o perfil seja visível para outros', example: true, required: false, default: true })
    @IsBoolean()
    @IsOptional()
    allowProfileVisibility?: boolean;

    @ApiProperty({ description: 'Permitir envio de notificações por e-mail', example: true, required: false, default: true })
    @IsBoolean()
    @IsOptional()
    allowEmailNotifications?: boolean;

    @ApiProperty({ description: 'Permitir comunicações de marketing', example: false, required: false, default: false })
    @IsBoolean()
    @IsOptional()
    allowMarketingEmails?: boolean;

    // --- Organizational ---
    @ApiProperty({ description: 'ID da unidade organizacional', example: 'd290f1ee-6c54-4b01-90e6-d701748f0851' })
    @IsUUID()
    @IsNotEmpty()
    organizationalUnitId: string;

    @ApiProperty({ description: 'Matrícula ou código do colaborador', example: 'EMP001', required: false })
    @IsString()
    @IsOptional()
    employeeCode?: string;

    @ApiProperty({ description: 'Cargo ou ocupação', example: 'Desenvolvedor Senior', required: false })
    @IsString()
    @IsOptional()
    jobTitle?: string;

    @ApiProperty({ description: 'ID do cargo', example: 'd290f1ee-6c54-4b01-90e6-d701748f0851', required: false })
    @IsUUID()
    @IsOptional()
    @Transform(({ value }) => value === "" ? null : value)
    positionId?: string;

    @ApiProperty({ description: 'ID do gestor direto (outro usuário)', example: 'a123b456-c78d-90ef-g123-h456i789j000', required: false })
    @IsUUID()
    @IsOptional()
    @Transform(({ value }) => value === "" ? null : value)
    managerUserId?: string;

    @ApiProperty({ description: 'Status atual do usuário', enum: UserStatus, example: UserStatus.ACTIVE })
    @IsEnum(UserStatus)
    @IsNotEmpty()
    status: UserStatus;

    // --- Social ---
    @ApiProperty({ description: 'Links para redes sociais', type: () => CreateSocialLinkDto, isArray: true, required: false })
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreateSocialLinkDto)
    @IsOptional()
    socialLinks?: CreateSocialLinkDto[];

    // --- Bio ---
    @ApiProperty({ description: 'Biografia curta ou descrição pessoal', example: 'Apaixonado por tecnologia e café.', required: false })
    @IsString()
    @IsOptional()
    bio?: string;

    @ApiProperty({ description: 'Slogan ou título profissional para o perfil', example: 'Fullstack Engineer | Node.js | React', required: false })
    @IsString()
    @IsOptional()
    headline?: string;

    // --- Additional Profile Data ---
    @ApiProperty({ description: 'Gênero', example: 'Masculino', required: false })
    @IsString()
    @IsOptional()
    gender?: string;

    @ApiProperty({ description: 'Tamanho de camiseta', example: 'M', required: false })
    @IsString()
    @IsOptional()
    shirtSize?: string;

    @ApiProperty({ description: 'Estado civil', example: 'Casado(a)', required: false })
    @IsString()
    @IsOptional()
    maritalStatus?: string;

    @ApiProperty({ description: 'Dependentes do usuário', type: () => CreateUserDependentDto, isArray: true, required: false })
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreateUserDependentDto)
    @IsOptional()
    dependents?: CreateUserDependentDto[];
}

export class CreateUserDependentDto {
    @ApiProperty({ description: 'ID opcional do dependente (para atualizações)', required: false })
    @IsUUID()
    @IsOptional()
    id?: string;

    @ApiProperty({ description: 'Nome do dependente', example: 'Mariazinha Silva' })
    @IsString()
    @IsNotEmpty()
    name: string;

    @ApiProperty({ description: 'Data de nascimento do dependente', example: '2015-10-12' })
    @IsDateString()
    @IsNotEmpty()
    dateOfBirth: string;
}

export class CreateSocialLinkDto {
    @ApiProperty({ description: 'ID opcional do link social (para atualizações)', required: false })
    @IsUUID()
    @IsOptional()
    id?: string;

    @ApiProperty({ description: 'Nome da rede social', example: 'LinkedIn' })
    @IsString()
    @IsNotEmpty()
    network: string;

    @ApiProperty({ description: 'URL completa do perfil', example: 'https://linkedin.com/in/joaosilva' })
    @IsString()
    @IsNotEmpty()
    url: string;
}
