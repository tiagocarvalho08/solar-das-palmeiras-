import { Injectable, Logger } from '@nestjs/common';
import Client from 'ssh2-sftp-client';
import { ConfigurationService } from '../configuration/configuration.service';

const SFTP_MODULE_KEY = 'sftp-import';

@Injectable()
export class SftpClientService {
    private readonly logger = new Logger(SftpClientService.name);

    constructor(private readonly configService: ConfigurationService) {}

    private async getConfigValue(key: string, fallback: string): Promise<string> {
        const value = await this.configService.getValue(SFTP_MODULE_KEY, key);
        return value ?? fallback;
    }

    private async createClient(): Promise<Client> {
        const client = new Client();
        const isLocalHost = process.env.DB_HOST === 'localhost' || process.env.DB_HOST === '127.0.0.1';
        const defaultHost = isLocalHost ? 'localhost' : 'eixo_sftp';
        const defaultPort = isLocalHost ? '2222' : '22';

        const config = {
            host: await this.getConfigValue('SFTP_HOST', process.env.SFTP_HOST || defaultHost),
            port: parseInt(await this.getConfigValue('SFTP_PORT', process.env.SFTP_PORT || defaultPort), 10),
            username: await this.getConfigValue('SFTP_USER', process.env.SFTP_USER || 'client_user'),
            password: await this.getConfigValue('SFTP_PASS', process.env.SFTP_PASS || 'password'),
        };

        try {
            await client.connect(config);
            return client;
        } catch (err) {
            this.logger.error(`SFTP Connection failed: ${(err as Error).message}`);
            throw err;
        }
    }

    async listFiles(remoteDir: string): Promise<Client.FileInfo[]> {
        const client = await this.createClient();
        try {
            return await client.list(remoteDir);
        } finally {
            await client.end();
        }
    }

    async downloadFile(remotePath: string): Promise<Buffer> {
        const client = await this.createClient();
        try {
            return await client.get(remotePath) as Buffer;
        } finally {
            await client.end();
        }
    }

    async moveFile(remotePath: string, destPath: string): Promise<void> {
        const client = await this.createClient();
        try {
            await client.rename(remotePath, destPath);
        } finally {
            await client.end();
        }
    }

    async deleteFile(remotePath: string): Promise<void> {
        const client = await this.createClient();
        try {
            await client.delete(remotePath);
        } finally {
            await client.end();
        }
    }

    async checkConnection(): Promise<boolean> {
        try {
            const client = await this.createClient();
            await client.end();
            return true;
        } catch (err) {
            return false;
        }
    }
}

