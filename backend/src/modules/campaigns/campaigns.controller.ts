import { Controller, Get, Post, Body, Patch, Param, Delete, Query, UseGuards, Request, UseInterceptors, UploadedFile, BadRequestException } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiConsumes, ApiBody } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import { CampaignsService } from './campaigns.service';
import { CampaignGoalsService } from './campaign-goals.service';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { UpdateCampaignDto } from './dto/update-campaign.dto';
import { CampaignQueryDto } from './dto/campaign-query.dto';
import { ImportGoalsDto } from './dto/import-goals.dto';
import { Campaign } from './campaign.entity';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CampaignStatus } from './campaign-status.enum';

@ApiTags('Campaigns')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller({ path: 'campaigns', version: '1' })
export class CampaignsController {
    constructor(
        private readonly campaignsService: CampaignsService,
        private readonly campaignGoalsService: CampaignGoalsService,
    ) { }

    @Post()
    @ApiOperation({ summary: 'Criar uma nova campanha' })
    @ApiResponse({ status: 201, type: Campaign })
    create(@Body() createCampaignDto: CreateCampaignDto, @Request() req) {
        return this.campaignsService.create(createCampaignDto, req.user.id);
    }

    @Get()
    @ApiOperation({ summary: 'Listar campanhas com filtros e paginação' })
    @ApiResponse({ status: 200, type: [Campaign] })
    findAll(@Query() query: CampaignQueryDto) {
        return this.campaignsService.findAll(query);
    }

    @Get('vitrine')
    @ApiOperation({ summary: 'Listar campanhas para a vitrine com indicadores consolidados' })
    @ApiResponse({ status: 200 })
    getVitrine(@Query() query: CampaignQueryDto) {
        return this.campaignsService.getVitrineCampaigns(query);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Obter detalhes de uma campanha' })
    @ApiResponse({ status: 200, type: Campaign })
    findOne(@Param('id') id: string) {
        return this.campaignsService.findOne(id);
    }

    @Patch(':id')
    @ApiOperation({ summary: 'Atualizar uma campanha' })
    @ApiResponse({ status: 200, type: Campaign })
    update(@Param('id') id: string, @Body() updateCampaignDto: UpdateCampaignDto, @Request() req) {
        return this.campaignsService.update(id, updateCampaignDto, req.user.id);
    }

    @Patch(':id/status')
    @ApiOperation({ summary: 'Alterar o status de uma campanha' })
    @ApiResponse({ status: 200, type: Campaign })
    updateStatus(@Param('id') id: string, @Body('status') status: CampaignStatus, @Request() req) {
        return this.campaignsService.updateStatus(id, status, req.user.id);
    }

    @Delete(':id')
    @ApiOperation({ summary: 'Remover uma campanha (Soft Delete)' })
    @ApiResponse({ status: 204 })
    remove(@Param('id') id: string, @Request() req) {
        return this.campaignsService.remove(id, req.user.id);
    }

    // ──────── Importação de Metas por Grupo ────────

    @Post(':id/goals/import')
    @ApiOperation({ summary: 'Importar metas por grupo via CSV ou Excel' })
    @ApiConsumes('multipart/form-data')
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                file: { type: 'string', format: 'binary', description: 'Arquivo CSV ou Excel (.xlsx)' },
                groupType: { type: 'string', enum: ['VENDEDOR', 'SUPERVISOR', 'GERENTE'] },
                goalType: { type: 'string', enum: ['FATURAMENTO', 'COBERTURA'] },
            },
        },
    })
    @ApiResponse({ status: 201, description: 'Importação processada com sucesso.' })
    @UseInterceptors(FileInterceptor('file'))
    async importGoals(
        @Param('id') campaignId: string,
        @Body() dto: ImportGoalsDto,
        @UploadedFile() file: any,
        @Request() req,
    ) {
        if (!file) {
            throw new BadRequestException('Arquivo é obrigatório.');
        }
        const authToken = req.headers.authorization;
        return this.campaignGoalsService.importGoals(
            campaignId,
            dto.groupType,
            dto.goalType,
            file,
            { id: req.user.id, name: req.user.fullName || req.user.name },
            authToken,
        );
    }

    @Get(':id/goals/imports')
    @ApiOperation({ summary: 'Listar histórico de versões de importação' })
    @ApiResponse({ status: 200 })
    findGoalImports(
        @Param('id') campaignId: string,
        @Query('page') page?: number,
        @Query('limit') limit?: number,
    ) {
        return this.campaignGoalsService.findImportsByCampaign(campaignId, page, limit);
    }

    @Get(':id/goals/imports/:importId')
    @ApiOperation({ summary: 'Listar metas de uma versão de importação' })
    @ApiResponse({ status: 200 })
    findGoalsByImport(
        @Param('importId') importId: string,
        @Query('page') page?: number,
        @Query('limit') limit?: number,
    ) {
        return this.campaignGoalsService.findGoalsByImport(importId, page, limit);
    }

    @Post(':id/goals/imports/:importId/restore')
    @ApiOperation({ summary: 'Restaurar uma versão anterior de importação como ativa' })
    @ApiResponse({ status: 200 })
    restoreGoalImport(
        @Param('id') campaignId: string,
        @Param('importId') importId: string,
        @Request() req,
    ) {
        return this.campaignGoalsService.restoreImport(
            campaignId,
            importId,
            { id: req.user.id, name: req.user.fullName || req.user.name },
        );
    }

    // ──────── Ranking Ativo ────────

    @Get(':id/ranking')
    @ApiOperation({ summary: 'Obter ranking ativo da campanha agrupado por grupo' })
    @ApiResponse({ status: 200 })
    getActiveRanking(@Param('id') campaignId: string) {
        return this.campaignGoalsService.getActiveRanking(campaignId);
    }

    @Get(':id/participants')
    @ApiOperation({ summary: 'Listar todos os participantes importados da campanha' })
    @ApiResponse({ status: 200 })
    findParticipantsByCampaign(@Param('id') campaignId: string) {
        return this.campaignGoalsService.findParticipantsByCampaign(campaignId);
    }

    @Get(':id/my-numbers')
    @ApiOperation({ summary: 'Obter números individuais do participante logado na campanha' })
    @ApiResponse({ status: 200 })
    async getMyNumbers(
        @Param('id') campaignId: string,
        @Request() req,
    ) {
        const isAdmin = req.user.permissions?.includes('CAMPANHA_ADMIN') || false;
        return this.campaignGoalsService.getMyNumbers(
            campaignId,
            req.user.id, // O participante logado busca por ele mesmo por padrão
            req.user.id,
            isAdmin,
        );
    }

    @Get(':id/user-numbers/:userId')
    @ApiOperation({ summary: 'Obter números individuais de um usuário específico (Requer CAMPANHA_ADMIN)' })
    @ApiResponse({ status: 200 })
    async getUserNumbers(
        @Param('id') campaignId: string,
        @Param('userId') targetUserId: string,
        @Request() req,
    ) {
        const isAdmin = req.user.permissions?.includes('CAMPANHA_ADMIN') || false;
        return this.campaignGoalsService.getMyNumbers(
            campaignId,
            targetUserId,
            req.user.id,
            isAdmin,
        );
    }
}
