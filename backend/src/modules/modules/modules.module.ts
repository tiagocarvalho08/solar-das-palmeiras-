import { Module as NestModule } from '@nestjs/common';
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
import { ApisController } from './apis.controller';
import { AuditModule } from '../audit/audit.module';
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
