import { Module as NestModule } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ModulesService } from './modules.service';
import { ModulesController } from './modules.controller';
import { Module as ModuleEntity } from './entities/module.entity';
import { ModuleRelease } from './entities/module-release.entity';
import { ModuleApi } from './entities/module-api.entity';
import { ModuleApiEndpoint } from './entities/module-api-endpoint.entity';
import { ModuleApiParameter } from './entities/module-api-parameter.entity';
import { ModuleApiHeader } from './entities/module-api-header.entity';
import { ModuleApiResponse } from './entities/module-api-response.entity';
import { ApisService } from './apis.service';
import { ModuleApiPermission } from './entities/module-api-permission.entity';
import { ModuleMenuItem } from './entities/module-menu-item.entity';
import { ModuleDependency } from './entities/module-dependency.entity';
import { ModuleMenuItemPermission } from './entities/module-menu-item-permission.entity';

import { ApisController } from './apis.controller';
import { AuditModule } from '../audit/audit.module';
import { PermissionsGuard } from '../../common/guards/permissions.guard';
import { ConfigurationModule } from '../configuration/configuration.module';
import { PermissionsModule } from '../permissions/permissions.module'; // Added import

@NestModule({
    imports: [
        TypeOrmModule.forFeature([
            ModuleEntity,
            ModuleRelease,
            ModuleApi,
            ModuleApiEndpoint,
            ModuleApiParameter,
            ModuleApiHeader,
            ModuleApiResponse,
            ModuleApiPermission,
            ModuleMenuItem,
            ModuleDependency,
            ModuleMenuItemPermission
        ]),
        AuditModule,
        ConfigurationModule,
        PermissionsModule // Re-added correctly
    ],
    controllers: [ModulesController, ApisController],
    providers: [ModulesService, ApisService],
    exports: [ModulesService, ApisService],
})
export class ModulesModule { }
