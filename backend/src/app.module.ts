
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { CustomizationModule } from './modules/customization/customization.module';
import { Settings } from './modules/customization/settings.entity';
import { MenuItem } from './modules/customization/menu-item.entity';
import { DbEditorModule } from './modules/dbeditor/dbeditor.module';
import { AuditModule } from './modules/audit/audit.module';
import { AuditEntry } from './modules/audit/audit-entry.entity';
import { AuditEntryField } from './modules/audit/audit-entry-field.entity';
import { AddressModule } from './modules/address/address.module';
import { AddressMaster } from './modules/address/address-master.entity';
import { Address } from './modules/address/address.entity';
import { CostCenterModule } from './modules/cost-center/cost-center.module';
import { CostCenter } from './modules/cost-center/cost-center.entity';

import { OrganizationalUnitModule } from './modules/organizational-unit/organizational-unit.module';
import { OrganizationalUnit } from './modules/organizational-unit/organizational-unit.entity';
import { OrganizationalUnitManagerHistory } from './modules/organizational-unit/organizational-unit-manager-history.entity';
import { UsersModule } from './modules/users/users.module';
import { User } from './modules/users/user.entity';
import { ClsModule } from 'nestjs-cls';
import { UserSocialLink } from './modules/users/user-social-link.entity';
import { ConfigurationModule } from './modules/configuration/configuration.module';
import { SettingsDefinition } from './modules/configuration/settings-definition.entity';
import { ConfigurationValue } from './modules/configuration/configuration-value.entity';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { SearchModule } from './modules/search/search.module';
import { Notification } from './modules/notifications/notification.entity';
import { ModulesModule } from './modules/modules/modules.module';
import { Module as ModuleEntity } from './modules/modules/entities/module.entity';
import { PositionsModule } from './modules/positions/positions.module';
import { PermissionsModule } from './modules/permissions/permissions.module';
import { Permission } from './modules/permissions/entities/permission.entity';
import { UserPermission } from './modules/permissions/entities/user-permission.entity';
import { PermissionRequest } from './modules/permissions/entities/permission-request.entity';
import { PermissionSetting } from './modules/permissions/entities/permission-setting.entity';
import { AuthModule } from './modules/auth/auth.module';
import { JwtAuthGuard } from './modules/auth/jwt-auth.guard';
import { PermissionsGuard } from './common/guards/permissions.guard';
import { EmailModule } from './modules/email/email.module';
import { DriveModule } from './modules/drive/drive.module';
import { DriveFile } from './modules/drive/entities/drive-file.entity';
import { ModuleApiPermission } from './modules/modules/entities/module-api-permission.entity';
import { DriveFileVersion } from './modules/drive/entities/drive-file-version.entity';
import { KanbanModule } from './modules/kanban/kanban.module';
import { Squad } from './modules/kanban/entities/squad.entity';
import { SquadMember } from './modules/kanban/entities/squad-member.entity';
import { PortalModule } from './modules/portal/portal.module';
import { CampaignsModule } from './modules/campaigns/campaigns.module';

@Module({
  imports: [
    ThrottlerModule.forRoot([{
      ttl: 60000,
      limit: 1000,
    }]),
    ScheduleModule.forRoot(),
    ClsModule.forRoot({
      global: true,
      middleware: { mount: true },
    }),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST || 'localhost',
      port: 5432,
      username: process.env.DB_USER || 'admin',
      password: process.env.DB_PASSWORD || 'password',
      database: process.env.DB_NAME || 'platform_db',
      entities: [
        Settings,
        MenuItem,
        AuditEntry,
        AuditEntryField,
        AddressMaster,
        Address,
        CostCenter,
        OrganizationalUnit,
        OrganizationalUnitManagerHistory,
        User,
        UserSocialLink,
        SettingsDefinition,
        ConfigurationValue,
        Notification,
        ModuleEntity,
        Permission,
        UserPermission,
        PermissionRequest,
        PermissionSetting,
        DriveFile,
        DriveFileVersion,
        ModuleApiPermission,
        Squad,
        SquadMember
      ],
      synchronize: false, // Auto-create tables disabled (use migrations)
      autoLoadEntities: true,
    }),
    CustomizationModule,
    DbEditorModule,
    AuditModule,
    AddressModule,
    CostCenterModule,
    OrganizationalUnitModule,
    UsersModule,
    ConfigurationModule,
    NotificationsModule,
    ModulesModule,
    SearchModule,
    PositionsModule,
    PermissionsModule,
    AuthModule,
    EmailModule,
    DriveModule,
    KanbanModule,
    PortalModule,
    CampaignsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: PermissionsGuard,
    },
  ],
})
export class AppModule { }
