import { Controller, Get, Post, Query, UseGuards, Param, Res, NotFoundException } from '@nestjs/common';
import type { Response } from 'express';
import { SftpImportService } from './sftp-import.service';
import { SftpClientService } from './sftp-client.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SftpImportFile } from './sftp-import-file.entity';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('sftp-import')
@UseGuards(JwtAuthGuard)
export class SftpImportController {
    constructor(
        private readonly sftpService: SftpImportService,
        private readonly sftpClientService: SftpClientService,
        @InjectRepository(SftpImportFile)
        private readonly fileRepository: Repository<SftpImportFile>,
    ) {}

    @Get('files')
    async getFiles(@Query() pagination: PaginationDto) {
        const { page = 1, limit = 10 } = pagination;
        const [data, total] = await this.fileRepository.findAndCount({
            skip: (page - 1) * limit,
            take: limit,
            order: { created_at: 'DESC' },
        });

        return {
            data,
            meta: {
                total,
                page,
                limit,
                lastPage: Math.ceil(total / limit),
            },
        };
    }

    @Post('scan')
    async triggerScan() {
        await this.sftpService.scanAndEnqueue();
        return { message: 'Scan triggered successfully' };
    }

    @Get('status')
    async getStatus() {
        const isConnected = await this.sftpClientService.checkConnection();
        return { isConnected };
    }

    @Get(':id/download')
    async downloadFile(@Param('id') id: string, @Res() res: Response) {
        console.log(`[SFTP] Solicitando download do arquivo ID: ${id}`);
        const fileRecord = await this.fileRepository.findOne({ where: { id } });
        if (!fileRecord) {
            throw new NotFoundException('File not found in database');
        }

        let fileBuffer: Buffer;
        try {
            // Caminho relativo para atmoz/sftp
            fileBuffer = await this.sftpClientService.downloadFile(`upload/${fileRecord.filename}`);
        } catch (err) {
            try {
                fileBuffer = await this.sftpClientService.downloadFile(`processed/${fileRecord.filename}`);
            } catch (err2) {
                console.error(`[SFTP] Arquivo não encontrado no servidor: ${fileRecord.filename}`);
                throw new NotFoundException('File not found on SFTP server');
            }
        }

        res.set({
            'Content-Type': 'application/octet-stream',
            'Content-Disposition': `attachment; filename="${fileRecord.filename}"`,
        });
        res.send(fileBuffer);
    }
}
