import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SftpImportFile, SftpFileStatus } from './sftp-import-file.entity';
import { SftpClientService } from './sftp-client.service';
import { AuditService } from '../audit/audit.service';
import { ConfigurationService } from '../configuration/configuration.service';

@Injectable()
export class SftpImportHandler {
    private readonly logger = new Logger(SftpImportHandler.name);

    constructor(
        @InjectRepository(SftpImportFile)
        private readonly fileRepository: Repository<SftpImportFile>,
        private readonly sftpClient: SftpClientService,
        private readonly audit: AuditService,
        private readonly configService: ConfigurationService,
    ) {}

    async handle(payload: { fileId: string; filename: string; remotePath: string }): Promise<void> {
        const { fileId, filename, remotePath } = payload;
        this.logger.log(`Processing file: ${filename} (${fileId})`);

        const fileRecord = await this.fileRepository.findOne({ where: { id: fileId } });
        if (!fileRecord) {
            throw new Error(`File record not found: ${fileId}`);
        }

        try {
            // Update status to PROCESSING
            fileRecord.status = SftpFileStatus.PROCESSING;
            await this.fileRepository.save(fileRecord);

            // 1. Download File
            const content = await this.sftpClient.downloadFile(remotePath);
            this.logger.log(`Downloaded ${filename} (${content.length} bytes)`);

            // 2. Logic for parsing (Placeholder for now)
            // Aqui entraria o parser de CSV/XLSX dependendo da extensão
            await this.processData(filename, content);

            // 3. Move to processed folder
            const processedDir = await this.configService.getValue('sftp-import', 'SFTP_PROCESSED_DIR') ?? 'processed';
            const destPath = `${processedDir}/${filename}`;
            
            try {
                await this.sftpClient.moveFile(remotePath, destPath);
            } catch (moveErr) {
                this.logger.warn(`Could not move file to processed folder: ${moveErr.message}. Deleting instead.`);
                await this.sftpClient.deleteFile(remotePath);
            }

            // 4. Success
            fileRecord.status = SftpFileStatus.SUCCESS;
            fileRecord.processed_at = new Date();
            await this.fileRepository.save(fileRecord);

            await this.audit.registerEvent({
                operation: 'SFTP_IMPORT_COMPLETED',
                moduleName: 'SftpImport',
                detail: { filename, fileId, status: 'SUCCESS' },
            });

        } catch (err) {
            this.logger.error(`Error processing file ${filename}: ${err.message}`);
            
            fileRecord.status = SftpFileStatus.ERROR;
            fileRecord.error_message = err.message;
            await this.fileRepository.save(fileRecord);

            await this.audit.registerEvent({
                operation: 'SFTP_IMPORT_FAILED',
                moduleName: 'SftpImport',
                detail: { filename, fileId, error: err.message },
            });

            throw err; // Permite que o background-job saiba que falhou
        }
    }

    private async processData(filename: string, content: Buffer): Promise<void> {
        // Implementar lógica de parser específica aqui futuramente
        this.logger.log(`Data processing logic for ${filename} would be executed here.`);
    }
}
