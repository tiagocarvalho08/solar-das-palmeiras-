import { Controller, Post, Body, UploadedFile, UseInterceptors, Request, Param } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiOperation, ApiConsumes, ApiResponse } from '@nestjs/swagger';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';
import { CampaignParticipantImportService } from './campaign-participant-import.service';
import { ImportParticipantsDto } from './dto/import-participants.dto';

@ApiTags('Campanhas - Participantes')
@Controller('campaigns/:id/participants')
export class CampaignParticipantImportController {
    constructor(private readonly importService: CampaignParticipantImportService) { }

    @Post('import')
    @RequirePermissions({ 'POST': 'CAMPANHA_PARTICIPANTES_IMPORT' })
    @ApiOperation({ summary: 'Importar participantes via arquivo', description: 'Realiza o upload de CSV/Excel para criar usuários e vinculá-los à campanha.' })
    @ApiConsumes('multipart/form-data')
    @UseInterceptors(FileInterceptor('file'))
    @ApiResponse({ status: 201, description: 'Importação processada com sucesso.' })
    async importParticipants(
        @UploadedFile() file: Express.Multer.File,
        @Body() dto: ImportParticipantsDto,
        @Request() req: any,
    ) {
        // Passamos o token original para as chamadas entre módulos (Reforçando Isolamento via API)
        const authToken = req.headers.authorization;
        const user = { id: req.user.id, name: req.user.name };

        return this.importService.import(dto.campaignId, file, user, authToken);
    }

    @Post('resend-email/:participantId')
    @RequirePermissions({ 'POST': 'CAMPANHA_PARTICIPANTES_IMPORT' })
    @ApiOperation({ summary: 'Reenviar e-mail de confirmação' })
    async resendEmail(
        @Param('participantId') participantId: string,
        @Request() req: any,
    ) {
        const authToken = req.headers.authorization;
        return this.importService.resendEmail(participantId, authToken);
    }
}
