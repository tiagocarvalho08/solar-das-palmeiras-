import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Permission } from './entities/permission.entity';
import { UserPermission } from './entities/user-permission.entity';
import { PermissionRequest } from './entities/permission-request.entity';
import { PermissionSetting } from './entities/permission-setting.entity';
import { PermissionsService } from './permissions.service';
import { PermissionsSyncService } from './permissions-sync.service';
import { PermissionsController } from './permissions.controller';
import { UsersModule } from '../users/users.module';
import { OrganizationalUnitModule } from '../organizational-unit/organizational-unit.module';
import { PositionsModule } from '../positions/positions.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { AuditModule } from '../audit/audit.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([
            Permission,
            UserPermission,
            PermissionRequest,
            PermissionSetting
        ]),
        forwardRef(() => UsersModule),
        forwardRef(() => OrganizationalUnitModule),
        forwardRef(() => PositionsModule),
        forwardRef(() => NotificationsModule),
        forwardRef(() => AuditModule),
    ],
    controllers: [PermissionsController],
    providers: [PermissionsService, PermissionsSyncService],
    exports: [PermissionsService],
})
export class PermissionsModule { }
