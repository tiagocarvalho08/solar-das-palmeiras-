import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SftpImportFile } from './sftp-import-file.entity';
import { SftpClientService } from './sftp-client.service';
import { SftpImportService } from './sftp-import.service';
import { SftpImportHandler } from './sftp-import.handler';
import { SftpImportScanner } from './sftp-import.scanner';
import { SftpImportController } from './sftp-import.controller';
import { BackgroundJobsModule } from '../background-jobs/background-jobs.module';
import { AuditModule } from '../audit/audit.module';
import { ConfigurationModule } from '../configuration/configuration.module';


@Module({
    imports: [
        TypeOrmModule.forFeature([SftpImportFile]),
        BackgroundJobsModule,
        AuditModule,
        forwardRef(() => ConfigurationModule),
    ],

    controllers: [SftpImportController],
    providers: [
        SftpClientService,
        SftpImportService,
        SftpImportHandler,
        SftpImportScanner,
    ],
    exports: [SftpImportService],
})
export class SftpImportModule {}
