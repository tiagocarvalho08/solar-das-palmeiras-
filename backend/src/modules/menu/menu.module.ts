import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MenuGroupItem } from './entities/menu-group-item.entity';
import { MenuService } from './menu.service';
import { MenuController } from './menu.controller';
import { PermissionsModule } from '../permissions/permissions.module';
import { CustomizationModule } from '../customization/customization.module';
import { AuditModule } from '../audit/audit.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([MenuGroupItem]),
        forwardRef(() => PermissionsModule),
        CustomizationModule,
        AuditModule
    ],
    controllers: [MenuController],
    providers: [MenuService],
    exports: [MenuService]
})
export class MenuModule {}
