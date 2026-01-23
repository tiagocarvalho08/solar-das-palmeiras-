import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DriveFile } from './entities/drive-file.entity';
import { DriveFileVersion } from './entities/drive-file-version.entity';
import { DriveService } from './drive.service';
import { DriveController } from './drive.controller';
import { ConfigurationModule } from '../configuration/configuration.module';
import { AuditModule } from '../audit/audit.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([DriveFile, DriveFileVersion]),
        ConfigurationModule,
        AuditModule
    ],
    providers: [DriveService],
    controllers: [DriveController],
    exports: [DriveService]
})
export class DriveModule { }
