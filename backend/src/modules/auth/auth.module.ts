import { Module, forwardRef } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { ConfigurationModule } from '../configuration/configuration.module';
import { UsersModule } from '../users/users.module';
import { AuditModule } from '../audit/audit.module';
import { ModulesModule } from '../modules/modules.module';
import { EmailModule } from '../email/email.module';
import { JwtAuthGuard } from './jwt-auth.guard';
import { CustomizationModule } from '../customization/customization.module';

@Module({
  imports: [
    ConfigurationModule,
    AuditModule,
    ModulesModule,
    EmailModule,
    CustomizationModule,
    forwardRef(() => UsersModule),
  ],
  providers: [AuthService],
  controllers: [AuthController],
  exports: [AuthService]
})
export class AuthModule { }
