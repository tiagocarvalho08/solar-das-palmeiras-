import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PortalController } from './portal.controller';
import { PortalService } from './portal.service';
import { PortalPage } from './entities/portal-page.entity';
import { PortalSession } from './entities/portal-session.entity';
import { PortalField } from './entities/portal-field.entity';
import { PortalHistory } from './entities/portal-history.entity';
import { PermissionsModule } from '../permissions/permissions.module';
import { AuditModule } from '../audit/audit.module';
import { ConfigurationModule } from '../configuration/configuration.module';
import { PortalAiService } from './portal-ai.service';
import { DriveModule } from '../drive/drive.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([PortalPage, PortalSession, PortalField, PortalHistory]),
    AuditModule,
    PermissionsModule,
    ConfigurationModule,
    DriveModule
  ],
  controllers: [PortalController],
  providers: [PortalService, PortalAiService],
  exports: [PortalService]
})
export class PortalModule { }
