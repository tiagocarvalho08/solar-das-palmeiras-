import { Controller, Get, Post, Body, Query, Param, Delete, Patch, UseInterceptors, UploadedFile, Request, Res, ParseUUIDPipe, ParseIntPipe, StreamableFile } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { DriveService } from './drive.service';
import { ApiTags, ApiOperation, ApiResponse, ApiConsumes, ApiBody, ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Public } from '../auth/public.decorator';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { CreateDriveFileDto, UploadVersionDto, UpdateDriveFileDto } from './dto/drive.dto';
import type { Response } from 'express';

@ApiTags('Drive')
@Controller({ path: 'drive', version: '1' })
@ApiBearerAuth()
export class DriveController {
    constructor(private readonly driveService: DriveService) { }

    @Get()
    @ApiOperation({ summary: 'Listar arquivos', description: 'Retorna a listagem de arquivos respeitando regras de visibilidade.' })
    @ApiResponse({ status: 200, description: 'Lista retornada.' })
    findAll(@Query() pagination: PaginationDto, @Request() req: any) {
        // Implementação simplificada de isAdmin para exemplo. 
        // Em produção, usar roles ou permissões do modulo users/permissions.
        const isAdmin = req.user.roles?.includes('ADMIN') || false;
        return this.driveService.findAll(pagination, req.user.id, isAdmin);
    }

    @Get('cleanup-candidates')
    @ApiOperation({ summary: 'Listar candidatos para limpeza física' })
    getCleanupCandidates(@Query('days', ParseIntPipe) days: number) {
        return this.driveService.findCleanupCandidates(days);
    }

    @Post('purge')
    @ApiOperation({ summary: 'Limpeza física definitiva de arquivos' })
    purge(@Body('ids') ids: string[], @Request() req: any) {
        return this.driveService.purgeFiles(ids, req.user);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Obter detalhes do arquivo' })
    @ApiParam({ name: 'id', format: 'uuid' })
    findOne(@Param('id', ParseUUIDPipe) id: string) {
        return this.driveService.findOne(id);
    }

    @Get(':id/versions')
    @ApiOperation({ summary: 'Listar versões do arquivo' })
    getVersions(@Param('id', ParseUUIDPipe) id: string) {
        return this.driveService.getVersions(id);
    }

    @Post('upload')
    @ApiOperation({ summary: 'Upload de novo arquivo' })
    @ApiConsumes('multipart/form-data')
    @UseInterceptors(FileInterceptor('file'))
    upload(@Body() dto: CreateDriveFileDto, @UploadedFile() file: any, @Request() req: any) {
        return this.driveService.uploadFile(dto, file, req.user);
    }

    @Post(':id/upload')
    @ApiOperation({ summary: 'Upload de nova versão' })
    @ApiParam({ name: 'id', format: 'uuid' })
    @ApiConsumes('multipart/form-data')
    @UseInterceptors(FileInterceptor('file'))
    uploadVersion(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UploadVersionDto,
        @UploadedFile() file: any,
        @Request() req: any
    ) {
        return this.driveService.uploadNewVersion(id, dto, file, req.user);
    }

    @Public()
    @Get(':id/download')
    @ApiOperation({ summary: 'Baixar última versão' })
    async download(
        @Param('id', ParseUUIDPipe) id: string,
        @Query('inline') inline: string,
        @Request() req: any,
        @Res({ passthrough: true }) res: Response
    ) {
        const { stream, mime_type, name } = await this.driveService.getDownloadStream(id, undefined, req.user);
        const disposition = inline === 'true' ? 'inline' : 'attachment';
        res.set({
            'Content-Type': mime_type,
            'Content-Disposition': `${disposition}; filename="${name}"`,
        });
        return new StreamableFile(stream);
    }

    @Public()
    @Get(':id/versions/:v/download')
    @ApiOperation({ summary: 'Baixar versão específica' })
    async downloadVersion(
        @Param('id', ParseUUIDPipe) id: string,
        @Param('v', ParseIntPipe) v: number,
        @Query('inline') inline: string,
        @Request() req: any,
        @Res({ passthrough: true }) res: Response
    ) {
        const { stream, mime_type, name } = await this.driveService.getDownloadStream(id, v, req.user);
        const disposition = inline === 'true' ? 'inline' : 'attachment';
        res.set({
            'Content-Type': mime_type,
            'Content-Disposition': `${disposition}; filename="${name}"`,
        });
        return new StreamableFile(stream);
    }

    @Patch(':id')
    @ApiOperation({ summary: 'Atualizar metadados do arquivo' })
    update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateDriveFileDto, @Request() req: any) {
        return this.driveService.update(id, dto, req.user);
    }


    @Delete(':id')
    @ApiOperation({ summary: 'Exclusão lógica do arquivo' })
    remove(@Param('id') id: string, @Request() req: any) {
        return this.driveService.softDelete(id, req.user);
    }
}
