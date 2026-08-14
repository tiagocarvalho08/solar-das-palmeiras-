import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersService } from './users.service';
import { UsersSeedService } from './users.seed.service';
import { UsersController } from './users.controller';
import { User } from './user.entity';
import { UserSocialLink } from './user-social-link.entity';
import { UserDependent } from './user-dependent.entity';
import { OrganizationalUnitModule } from '../organizational-unit/organizational-unit.module';
import { AuthModule } from '../auth/auth.module';
import { PermissionsModule } from '../permissions/permissions.module';
import { AuditModule } from '../audit/audit.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([User, UserSocialLink, UserDependent]),
        forwardRef(() => AuthModule),
        forwardRef(() => PermissionsModule), // Circular dependency
        AuditModule, // Needed for PermissionsGuard
        OrganizationalUnitModule,
    ],
    controllers: [UsersController],
    providers: [UsersService, UsersSeedService],
    exports: [UsersService],
})
export class UsersModule { }
