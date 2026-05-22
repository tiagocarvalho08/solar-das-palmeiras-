import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { SftpImportService } from './sftp-import.service';

@Injectable()
export class SftpImportScanner {
    private readonly logger = new Logger(SftpImportScanner.name);

    constructor(private readonly sftpService: SftpImportService) {}

    @Cron(CronExpression.EVERY_MINUTE)
    async handleCron() {
        this.logger.debug('Running SFTP Scanner Job');
        await this.sftpService.scanAndEnqueue();
    }
}
