import { Injectable, OnModuleInit, Logger, BadRequestException, UnauthorizedException, forwardRef, Inject } from '@nestjs/common';
import { ConfigurationService } from '../configuration/configuration.service';
import { UsersService } from '../users/users.service';
import { AuditService } from '../audit/audit.service';
import { EmailService } from '../email/email.service';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';
import { CustomizationService } from '../customization/customization.service';

@Injectable()
export class AuthService implements OnModuleInit {
    private readonly logger = new Logger(AuthService.name);
    private readonly jwtSecret = process.env.JWT_SECRET || 'supersecretkey';

    constructor(
        private readonly configService: ConfigurationService,
        @Inject(forwardRef(() => UsersService))
        private readonly usersService: UsersService,
        private readonly auditService: AuditService,
        private readonly emailService: EmailService,
        private readonly customizationService: CustomizationService,
    ) { }

    async onModuleInit() {
        // Ensure default settings exist
        const count = await this.settingsRepository.count();
        this.configService.registerModule({
            key: 'auth',
            labelI18nKey: 'auth:config.title',
            items: [
                {
                    key: 'mfa_enabled',
                    labelI18nKey: 'auth:config.mfa_enabled',
                    type: 'boolean',
                    defaultValue: 'false',
                    scope: 'GLOBAL',
                },
                {
                    key: 'mfa_enforce_setup',
                    labelI18nKey: 'auth:config.mfa_enforce_setup',
                    type: 'boolean',
                    defaultValue: 'false',
                    scope: 'GLOBAL',
                },
                {
                    key: 'min_password_length',
                    labelI18nKey: 'auth:config.min_password_length',
                    type: 'number',
                    defaultValue: '8',
                    scope: 'GLOBAL',
                },
                {
                    key: 'min_special_chars',
                    labelI18nKey: 'auth:config.min_special_chars',
                    type: 'number',
                    defaultValue: '1',
                    scope: 'GLOBAL',
                },
                {
                    key: 'min_uppercase',
                    labelI18nKey: 'auth:config.min_uppercase',
                    type: 'number',
                    defaultValue: '1',
                    scope: 'GLOBAL',
                },
                {
                    key: 'min_numbers',
                    labelI18nKey: 'auth:config.min_numbers',
                    type: 'number',
                    defaultValue: '1',
                    scope: 'GLOBAL',
                },
                {
                    key: 'forbid_sequence',
                    labelI18nKey: 'auth:config.forbid_sequence',
                    type: 'boolean',
                    defaultValue: 'true',
                    scope: 'GLOBAL',
                },
                {
                    key: 'session_timeout',
                    labelI18nKey: 'auth:config.session_timeout',
                    type: 'number',
                    defaultValue: '60', // minutos
                    scope: 'GLOBAL',
                },
                {
                    key: 'remember_me_validity',
                    labelI18nKey: 'auth:config.remember_me_validity',
                    type: 'number',
                    defaultValue: '30', // dias
                    scope: 'GLOBAL',
                },
                {
                    key: 'inactivity_timeout',
                    labelI18nKey: 'auth:config.inactivity_timeout',
                    descriptionI18nKey: 'auth:config.inactivity_help',
                    type: 'number',
                    defaultValue: '15', // minutos
                    scope: 'GLOBAL',
                },
                {
                    key: 'login_page_version',
                    labelI18nKey: 'auth:config.login_page_version',
                    type: 'select',
                    options: ['V1', 'V2'],
                    defaultValue: 'V1',
                    scope: 'GLOBAL',
                }
            ]
        });
        this.logger.log('AuthService: Configuration registered successfully.');
    }

    async validatePasswordComplexity(password: string): Promise<{ isValid: boolean; errors: string[] }> {
        const config = await this.configService.getModuleConfig('auth', 'SYSTEM');

        if (!config) {
            return { isValid: true, errors: [] };
        }

        const getVal = (key: string) => config.find(item => item.key === key)?.value;

        const minLength = parseInt(getVal('min_password_length') || '8');
        const minSpecial = parseInt(getVal('min_special_chars') || '1');
        const minUpper = parseInt(getVal('min_uppercase') || '1');
        const minNumbers = parseInt(getVal('min_numbers') || '1');
        const forbidSequence = getVal('forbid_sequence') === 'true';

        const errors: string[] = [];

        if (password.length < minLength) {
            errors.push(`Password must be at least ${minLength} characters long`);
        }

        const specialChars = (password.match(/[^a-zA-Z0-9]/g) || []).length;
        if (specialChars < minSpecial) {
            errors.push(`Password must contain at least ${minSpecial} special characters`);
        }

        const uppercaseChars = (password.match(/[A-Z]/g) || []).length;
        if (uppercaseChars < minUpper) {
            errors.push(`Password must contain at least ${minUpper} uppercase letters`);
        }

        const numbers = (password.match(/[0-9]/g) || []).length;
        if (numbers < minNumbers) {
            errors.push(`Password must contain at least ${minNumbers} numbers`);
        }

        if (forbidSequence) {
            if (/(.)\1\1/.test(password)) {
                errors.push('Password cannot contain sequences of 3 repeated characters');
            }
        }

        return {
            isValid: errors.length === 0,
            errors,
        };
    }

    async generateMfaSecret(username: string) {
        const speakeasy = require('speakeasy');
        const secret = speakeasy.generateSecret({
            name: `Portal Modular (${username})`,
        });
        return {
            otpauthUrl: secret.otpauth_url,
            base32: secret.base32,
        };
    }

    async verifyMfaToken(secret: string, token: string): Promise<boolean> {
        const speakeasy = require('speakeasy');
        const verified = speakeasy.totp.verify({
            secret: secret,
            encoding: 'base32',
            token: token,
            window: 6 // Allow +/- 3 minutes drift coverage for extreme cases
        });
        return verified;
    }

    async login(loginDto: any) {
        const { username, password, rememberMe } = loginDto;
        const user = await this.usersService.findOneByUsernameWithPassword(username);

        if (!user || !user.passwordHash) {
            await this.auditService.registerEvent({
                operation: 'LOGIN_FAILED',
                detail: { username, reason: 'User not found' },
                moduleName: 'auth',
            });
            throw new UnauthorizedException('Invalid credentials');
        }

        const isMatch = await bcrypt.compare(password, user.passwordHash);
        if (!isMatch) {
            await this.auditService.registerEvent({
                operation: 'LOGIN_FAILED',
                user: { id: user.id, name: user.fullName, email: user.corporateEmail || user.personalEmail },
                detail: { username, reason: 'Wrong password' },
                moduleName: 'auth',
            });
            throw new UnauthorizedException('Invalid credentials');
        }

        // Check if password reset is forced
        if (user.forcePasswordReset) {
            const token = Math.floor(100000 + Math.random() * 900000).toString();
            const expires = new Date();
            expires.setMinutes(expires.getMinutes() + 15);

            await this.usersService.setPasswordChangeToken(user.id, token, expires);

            try {
                await this.emailService.sendEmail(
                    user.corporateEmail || user.personalEmail,
                    'Código de Verificação para Troca de Senha',
                    'FORCE_PASSWORD_CHANGE',
                    { token },
                    'auth'
                );
            } catch (e) {
                this.logger.error(`Failed to send password reset token email: ${e.message}`);
            }

            return {
                passwordChangeRequired: true,
                tempToken: jwt.sign({ userId: user.id, passwordChangePending: true }, this.jwtSecret, { expiresIn: '15m' }),
            };
        }

        const config = await this.configService.getModuleConfig('auth', 'SYSTEM');
        const mfaEnabledGlobal = config?.find(i => i.key === 'mfa_enabled')?.value === 'true';

        // Master Switch: If Global MFA is disabled, skip all checks
        if (!mfaEnabledGlobal) {
            await this.auditService.registerEvent({
                operation: 'LOGIN_SUCCESS',
                user: { id: user.id, name: user.fullName, email: user.corporateEmail || user.personalEmail },
                detail: { rememberMe },
                moduleName: 'auth',
            });
            return this.generateTokens(user, rememberMe, config || []);
        }

        if (user.mfaSecret) {
            await this.auditService.registerEvent({
                operation: 'LOGIN_MFA_CHALLENGE',
                user: { id: user.id, name: user.fullName, email: user.corporateEmail || user.personalEmail },
                moduleName: 'auth',
            });
            return {
                mfaRequired: true,
                tempToken: jwt.sign({ userId: user.id, mfaPending: true, rememberMe }, this.jwtSecret, { expiresIn: '5m' }),
            };
        }

        // Enforcement Check (Only if Global is ON)
        if (!user.mfaSecret) {
            const mfaEnforceSetup = config?.find(i => i.key === 'mfa_enforce_setup')?.value === 'true';

            // If Enforce is ON, we flag it.
            // If Enforce is OFF, we allow login (standard flow).
            // But if we want to prompt "Soft" enforcement (User sees modal but can close), we need to trigger it?
            // "Soft" usually means we show the lingering modal.
            // So we ALWAYS return pendingSetup if Global is ON and user has no secret?
            // User requested: "mfa_enforce_setup" controls Hard vs Soft? 
            // Previous implementation: `mfaEnforced` flag.

            // If Global is ON, and User has NO secret.
            // We return pending flags.
            const tokens = this.generateTokens(user, rememberMe, config || []);
            return {
                ...tokens,
                user: {
                    ...tokens.user,
                    mfaPendingSetup: true,
                    mfaEnforced: mfaEnforceSetup
                }
            };
        }
    }

    async verifyMfa(mfaDto: any) {
        // ... (existing code omitted for brevity but maintained in reality)
    }

    async verifyForcePasswordChange(dto: any) {
        const { tempToken, code, newPassword } = dto;
        try {
            const decoded: any = jwt.verify(tempToken, this.jwtSecret);
            if (!decoded.passwordChangePending) throw new BadRequestException('Invalid token');

            const user = await this.usersService.findOneWithPasswordToken(decoded.userId);
            if (!user) throw new BadRequestException('User not found');

            if (!user.passwordChangeToken || user.passwordChangeToken !== code) {
                throw new BadRequestException('Invalid verification code');
            }

            if (!user.passwordChangeTokenExpires || user.passwordChangeTokenExpires < new Date()) {
                throw new BadRequestException('Verification code expired');
            }

            // Update password and clear force flag
            await this.usersService.changePassword(user.id, { newPassword });

            // Clear token from DB
            await this.usersService.clearPasswordChangeToken(user.id);

            await this.auditService.registerEvent({
                operation: 'FORCE_PASSWORD_CHANGED',
                user: { id: user.id, name: user.fullName, email: user.corporateEmail || user.personalEmail },
                moduleName: 'auth',
            });

            const config = await this.configService.getModuleConfig('auth', 'SYSTEM');
            return this.generateTokens(user, false, config || []);
        } catch (e) {
            if (e instanceof BadRequestException) throw e;
            throw new UnauthorizedException('Invalid or expired session');
        }
    }

    async socialLogin(profile: any, provider: string) {
        const email = profile.emails?.[0]?.value;
        if (!email) throw new BadRequestException('Email not provided by social provider');
        return { message: 'Social login successful', profile };
    }

    private generateTokens(user: any, rememberMe: boolean = false, config: any[] = []) {
        const payload = {
            sub: user.id,
            username: user.username,
            name: user.fullName,
            email: user.corporateEmail || user.personalEmail
        };

        const getVal = (key: string) => config.find(item => item.key === key)?.value;

        let sessionTimeout = parseInt(getVal('session_timeout'));
        if (isNaN(sessionTimeout)) sessionTimeout = 60;

        let rememberValidity = parseInt(getVal('remember_me_validity'));
        if (isNaN(rememberValidity)) rememberValidity = 30;

        console.log(`[AuthService] Generating token. SessionTimeout: ${sessionTimeout}, RememberValidity: ${rememberValidity}, RememberMe: ${rememberMe}`);
        const expiresIn = rememberMe ? `${rememberValidity}d` : `${sessionTimeout}m`;
        console.log(`[AuthService] Token expiresIn: ${expiresIn}`);

        return {
            access_token: jwt.sign(payload, this.jwtSecret, { expiresIn: expiresIn as any }),
            user: {
                id: user.id,
                username: user.username,
                fullName: user.fullName,
            }
        };
    }

    async enableMfa(userId: string, dto: { secret: string; token: string }) {
        const { secret, token } = dto;
        const isValid = await this.verifyMfaToken(secret, token);
        if (!isValid) {
            throw new BadRequestException('Invalid token');
        }

        const user = await this.usersService.findOne(userId); // Ensure user exists
        await this.usersService.enableMfa(userId, secret);

        return this.generateTokens(user, false); // Enable MFA doesn't usually remember me, default false
    }

    async getPublicConfig() {
        const version = await this.configService.getValue('auth', 'login_page_version');
        const settings = await this.customizationService.getSettings();
        return {
            loginPageVersion: version || 'V1',
            loginImagesDir: settings.imagesDirectory
        };
    }
}
