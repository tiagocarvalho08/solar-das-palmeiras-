import { Controller, Post, Body, Get, UseGuards, Req, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from './jwt-auth.guard';
import { Public } from './public.decorator';

@ApiTags('Authentication')
@Controller({ path: 'auth', version: '1' })
export class AuthController {
    constructor(private readonly authService: AuthService) { }

    @Public()
    @Get('config')
    @ApiOperation({ summary: 'Obter configurações públicas de autenticação' })
    async getConfig() {
        return this.authService.getPublicConfig();
    }

    @Post('login')
    @ApiOperation({ summary: 'Login local com usuário e senha' })
    async login(@Body() loginDto: any) {
        return this.authService.login(loginDto);
    }

    @Post('mfa/verify')
    @ApiOperation({ summary: 'Verificar token MFA' })
    async verifyMfa(@Body() mfaDto: any) {
        return this.authService.verifyMfa(mfaDto);
    }

    @Public()
    @Post('force-password/verify')
    @ApiOperation({ summary: 'Verificar token de troca de senha obrigatória e atualizar senha' })
    async verifyForcePasswordChange(@Body() dto: any) {
        return this.authService.verifyForcePasswordChange(dto);
    }

    @Get('google')
    @ApiOperation({ summary: 'Redirecionar para login do Google' })
    googleLogin() {
        // Redirecionamento gerido pelo Passport
    }

    @Get('google/callback')
    async googleAuthCallback(@Req() req: any) {
        return this.authService.socialLogin(req.user, 'google');
    }

    @Get('microsoft')
    @ApiOperation({ summary: 'Redirecionar para login da Microsoft' })
    microsoftLogin() {
        // Redirecionamento gerido pelo Passport
    }

    @Get('microsoft/callback')
    async microsoftAuthCallback(@Req() req: any) {
        return this.authService.socialLogin(req.user, 'microsoft');
    }

    @Get('mfa/setup')
    @ApiOperation({ summary: 'Gerar segredo MFA', description: 'Gera um segredo MFA para o usuário logado.' })
    @ApiBearerAuth()
    async setupMfa(@Req() req: any) {
        return this.authService.generateMfaSecret(req.user.username);
    }

    @Post('mfa/enable')
    @ApiOperation({ summary: 'Ativar MFA', description: 'Valida o token e ativa o MFA para o usuário.' })
    @ApiBearerAuth()
    async enableMfa(@Req() req: any, @Body() body: { secret: string; token: string }) {
        return this.authService.enableMfa(req.user.id, body);
    }
}
