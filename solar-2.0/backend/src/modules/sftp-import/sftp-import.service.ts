import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SftpImportFile, SftpFileStatus } from './sftp-import-file.entity';
import { SftpClientService } from './sftp-client.service';
import { BackgroundJobsService } from '../background-jobs/background-jobs.service';
import { AuditService } from '../audit/audit.service';
import { ConfigurationService } from '../configuration/configuration.service';
import { SftpImportHandler } from './sftp-import.handler';

@Injectable()
export class SftpImportService implements OnModuleInit {
    private readonly logger = new Logger(SftpImportService.name);

    constructor(
        @InjectRepository(SftpImportFile)
        private readonly fileRepository: Repository<SftpImportFile>,
        private readonly sftpClient: SftpClientService,
        private readonly backgroundJobs: BackgroundJobsService,
        private readonly audit: AuditService,
        private readonly configService: ConfigurationService,
        private readonly sftpHandler: SftpImportHandler,
    ) {}

    onModuleInit() {
        const isLocalHost = process.env.DB_HOST === 'localhost' || process.env.DB_HOST === '127.0.0.1';
        const defaultHost = isLocalHost ? 'localhost' : 'eixo_sftp';
        const defaultPort = isLocalHost ? '2222' : '22';

        this.configService.registerModule({
            key: 'sftp-import',
            labelI18nKey: 'sftp:config.title',
            icon: 'DownloadCloud',
            category: 'system',
            items: [
                { key: 'SFTP_HOST', type: 'text', labelI18nKey: 'sftp:config.host', defaultValue: defaultHost, scope: 'GLOBAL' },
                { key: 'SFTP_PORT', type: 'number', labelI18nKey: 'sftp:config.port', defaultValue: defaultPort, scope: 'GLOBAL' },
                { key: 'SFTP_USER', type: 'text', labelI18nKey: 'sftp:config.user', defaultValue: 'client_user', scope: 'GLOBAL' },
                { key: 'SFTP_PASS', type: 'password', labelI18nKey: 'sftp:config.pass', defaultValue: 'password', scope: 'GLOBAL' },
                { key: 'SFTP_REMOTE_DIR', type: 'text', labelI18nKey: 'sftp:config.remote_dir', defaultValue: 'upload', scope: 'GLOBAL' },
                { key: 'SFTP_PROCESSED_DIR', type: 'text', labelI18nKey: 'sftp:config.processed_dir', defaultValue: 'processed', scope: 'GLOBAL' },
            ]
        });

        this.backgroundJobs.registerHandler('SFTP_IMPORT', {
            handle: async (payload: any) => {
                await this.sftpHandler.handle(payload);
            },
        });
        this.logger.log('Registered SFTP_IMPORT background job handler.');
    }

    async scanAndEnqueue(): Promise<void> {
        const remoteDir = await this.configService.getValue('sftp-import', 'SFTP_REMOTE_DIR') ?? 'upload';
        this.logger.log(`Scanning SFTP directory: ${remoteDir}`);

        try {
            const files = await this.sftpClient.listFiles(remoteDir);
            
            for (const file of files) {
                // Apenas arquivos (ignora diretórios)
                if (file.type !== '-') continue;

                // Verifica se já processamos ou estamos processando este arquivo
                const existing = await this.fileRepository.findOne({ where: { filename: file.name } });
                
                if (!existing) {
                    this.logger.log(`New file detected: ${file.name}. Enqueueing job.`);
                    
                    // Registra no banco local
                    const newFile = this.fileRepository.create({
                        filename: file.name,
                        status: SftpFileStatus.PENDING,
                    });
                    await this.fileRepository.save(newFile);

                    // Enfileira job assíncrono
                    await this.backgroundJobs.enqueue('SFTP_IMPORT', {
                        fileId: newFile.id,
                        filename: file.name,
                        remotePath: `${remoteDir}/${file.name}`,
                    });

                    // Auditoria
                    await this.audit.registerEvent({
                        operation: 'SFTP_FILE_DETECTED',
                        moduleName: 'SftpImport',
                        detail: { filename: file.name, size: file.size },
                    });
                }
            }
        } catch (err) {
            this.logger.error(`Failed to scan SFTP: ${err.message}`);
        }
    }
}
