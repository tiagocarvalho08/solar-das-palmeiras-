import { Controller, Post, Body, Get, UseGuards, Req, BadRequestException, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

@ApiTags('Authentication')
@Controller({ path: 'auth', version: '1' })
export class AuthController {
    constructor(private readonly authService: AuthService) { }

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
}
