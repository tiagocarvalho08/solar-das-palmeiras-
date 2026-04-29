
import { CustomizationModule } from './customization/customization.module';
import { Settings } from './customization/settings.entity';
import { MenuItem } from './customization/menu-item.entity';
import { DbEditorModule } from './dbeditor/dbeditor.module';
import { AuditModule } from './audit/audit.module';
import { AuditEntry } from './audit/audit-entry.entity';
import { AuditEntryField } from './audit/audit-entry-field.entity';
import { AddressModule } from './address/address.module';
import { AddressMaster } from './address/address-master.entity';
import { Address } from './address/address.entity';
import { CostCenterModule } from './cost-center/cost-center.module';
import { CostCenter } from './cost-center/cost-center.entity';
import { OrganizationalUnitModule } from './organizational-unit/organizational-unit.module';
import { OrganizationalUnit } from './organizational-unit/organizational-unit.entity';
import { OrganizationalUnitManagerHistory } from './organizational-unit/organizational-unit-manager-history.entity';
import { UsersModule } from './users/users.module';
import { User } from './users/user.entity';
import { UserSocialLink } from './users/user-social-link.entity';
import { ConfigurationModule } from './configuration/configuration.module';
import { SettingsDefinition } from './configuration/settings-definition.entity';
import { ConfigurationValue } from './configuration/configuration-value.entity';
import { NotificationsModule } from './notifications/notifications.module';
import { Notification } from './notifications/notification.entity';
import { ModulesModule } from './modules/modules.module';
import { Module as ModuleEntity } from './modules/entities/module.entity';
import { SearchModule } from './search/search.module';
import { PositionsModule } from './positions/positions.module';
import { PermissionsModule } from './permissions/permissions.module';
import { Permission } from './permissions/entities/permission.entity';
import { UserPermission } from './permissions/entities/user-permission.entity';
import { PermissionRequest } from './permissions/entities/permission-request.entity';
import { PermissionSetting } from './permissions/entities/permission-setting.entity';
import { PermissionGroupHome } from './permissions/entities/permission-group-home.entity';
import { AuthModule } from './auth/auth.module';
import { EmailModule } from './email/email.module';
import { DriveModule } from './drive/drive.module';
import { DriveFile } from './drive/entities/drive-file.entity';
import { DriveFileVersion } from './drive/entities/drive-file-version.entity';
import { ModuleApiPermission } from './modules/entities/module-api-permission.entity';
import { KanbanModule } from './kanban/kanban.module';
import { Squad } from './kanban/entities/squad.entity';
import { SquadMember } from './kanban/entities/squad-member.entity';
import { PortalModule } from './portal/portal.module';
import { BackgroundJobsModule } from './background-jobs/background-jobs.module';
import { BackgroundJob } from './background-jobs/background-job.entity';
import { BlogModule } from './blog/blog.module';
import { BlogPost } from './blog/entities/blog-post.entity';
import { BlogSetting } from './blog/entities/blog-setting.entity';
import { DumontModule } from './dumont/dumont.module';
import { DumontWorkflow } from './dumont/entities/dumont-workflow.entity';
import { DumontStep } from './dumont/entities/dumont-step.entity';
import { DumontStepExecution } from './dumont/entities/dumont-step-execution.entity';
import { DumontChatMessage } from './dumont/entities/dumont-chat-message.entity';

export const CORE_MODULES = [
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
    BackgroundJobsModule,
    BlogModule,
    DumontModule,
];

export const CORE_ENTITIES = [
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
    PermissionGroupHome,
    DriveFile,
    DriveFileVersion,
    ModuleApiPermission,
    Squad,
    SquadMember,
    BackgroundJob,
    BlogPost,
    BlogSetting,
    DumontWorkflow,
    DumontStep,
    DumontStepExecution,
    DumontChatMessage,
];
