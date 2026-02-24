import { Controller, Get, Post, Body, Patch, Param, Delete, Query, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { CampaignsService } from './campaigns.service';
import { CreateCampaignDto } from './dto/create-campaign.dto';
import { UpdateCampaignDto } from './dto/update-campaign.dto';
import { CampaignQueryDto } from './dto/campaign-query.dto';
import { Campaign } from './campaign.entity';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CampaignStatus } from './campaign-status.enum';

@ApiTags('Campaigns')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller({ path: 'campaigns', version: '1' })
export class CampaignsController {
    constructor(private readonly campaignsService: CampaignsService) { }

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
}
