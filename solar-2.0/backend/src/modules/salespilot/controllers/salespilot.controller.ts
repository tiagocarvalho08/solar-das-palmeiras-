import { Controller, Get, Post, Body, Param, Patch, Query } from '@nestjs/common';
import { LeadsService } from '../services/leads.service';
import { CopilotService } from '../services/copilot.service';
import { CampaignsService } from '../services/campaigns.service';
import { CampaignExecutionService } from '../services/campaign-execution.service';
import { Lead, LeadStatus } from '../entities/lead.entity';
import { InteractionType } from '../entities/interaction.entity';
import { UsersService } from '../../users/users.service';
import { SalesPilotAiService } from '../services/salespilot-ai.service';

@Controller('salespilot')
export class SalesPilotController {
    constructor(
        private readonly leadsService: LeadsService,
        private readonly copilotService: CopilotService,
        private readonly campaignsService: CampaignsService,
        private readonly campaignExecutionService: CampaignExecutionService,
        private readonly usersService: UsersService,
        private readonly aiService: SalesPilotAiService,
    ) {}

    // --- Leads ---
    @Post('leads')
    async createLead(@Body() data: Partial<Lead>) {
        return this.leadsService.create(data);
    }

    @Get('leads')
    async findAllLeads() {
        return this.leadsService.findAll();
    }

    @Get('leads/tags')
    async getAllTags() {
        return this.leadsService.getAllTags();
    }

    @Get('leads/:id')
    async findOneLead(@Param('id') id: string) {
        return this.leadsService.findOne(id);
    }

    @Patch('leads/:id')
    async updateLead(@Param('id') id: string, @Body() data: Partial<Lead>) {
        return this.leadsService.update(id, data);
    }

    @Patch('leads/:id/status')
    async updateLeadStatus(@Param('id') id: string, @Body('status') status: LeadStatus) {
        return this.leadsService.updateStatus(id, status);
    }

    @Post('leads/:id/products')
    async setLeadProducts(@Param('id') id: string, @Body('products') products: { name: string, value: number }[]) {
        return this.leadsService.setProducts(id, products);
    }

    @Patch('leads/:id/responsible')
    async updateResponsible(@Param('id') id: string, @Body('responsibleId') responsibleId: string) {
        return this.leadsService.update(id, { responsibleId });
    }

    @Get('users')
    async getUsers() {
        const result = await this.usersService.findAll({ page: 1, limit: 100 });
        return result.data;
    }

    // --- Timeline ---
    @Post('leads/:id/interactions')
    async addInteraction(
        @Param('id') id: string,
        @Body() body: { type: InteractionType, content: string, metadata?: any }
    ) {
        return this.leadsService.addInteraction(id, body.type, body.content, body.metadata);
    }

    // --- Campaigns ---
    @Get('campaigns')
    async findAllCampaigns() {
        return this.campaignsService.findAll();
    }

    @Post('campaigns')
    async createCampaign(@Body() data: any) {
        return this.campaignsService.createWithSteps(data);
    }

    @Get('campaigns/:id')
    async findOneCampaign(@Param('id') id: string) {
        return this.campaignsService.findOne(id);
    }

    @Get('campaigns/:id/suggested-leads')
    async suggestLeads(@Param('id') id: string) {
        return this.campaignExecutionService.suggestLeadsForCampaign(id);
    }

    @Get('leads/:id/next-actions')
    async getNextActions(@Param('id') id: string) {
        return this.campaignExecutionService.getSuggestedActions(id);
    }

    @Post('leads/:id/enroll')
    async enrollLead(@Param('id') id: string, @Body('campaignId') campaignId: string) {
        return this.campaignExecutionService.enrollLead(id, campaignId);
    }

    @Get('leads/:id/campaigns/:campaignId/personalize')
    async personalizeAction(@Param('id') id: string, @Param('campaignId') campaignId: string) {
        const message = await this.campaignExecutionService.personalizeAction(id, campaignId);
        return { message };
    }

    @Post('leads/:id/campaigns/:campaignId/complete')
    async completeAction(@Param('id') id: string, @Param('campaignId') campaignId: string, @Body('content') content?: string) {
        return this.campaignExecutionService.completeAction(id, campaignId, content);
    }

    // --- Copilot ---
    @Get('dashboard/tasks')
    async getDailyTasks(@Query('userId') userId: string) {
        return this.copilotService.generateDailyTasks(userId);
    }

    @Get('dashboard/alerts')
    async getOverdueAlerts() {
        return this.campaignExecutionService.getOverdueActions();
    }

    @Post('copilot/refine')
    async refineMessage(@Body() body: { originalText: string, guidance: string }) {
        const refined = await this.copilotService.refineMessage(body.originalText, body.guidance);
        return { refined };
    }

    @Post('copilot/chat')
    async chat(@Body('history') history: string) {
        const reply = await this.copilotService.chat(history);
        return { reply };
    }

    @Post('copilot/campaign/generate')
    async generateCampaign(@Body('briefing') briefing: string) {
        return this.copilotService.generateCampaign(briefing);
    }

    @Post('copilot/confirm-suggestions')
    async confirmSuggestions(@Body() data: any, @Query('userId') userId: string) {
        return this.aiService.confirmAiSuggestions(userId, data);
    }

    // --- AI Intelligence ---
    @Post('ai/process-minute')
    async processMinute(@Body('text') text: string, @Query('userId') userId: string) {
        return this.aiService.processMinute(text, userId);
    }

    @Post('ai/summarize/:leadId')
    async summarizeLead(@Param('leadId') leadId: string) {
        const summary = await this.aiService.updateLeadSummary(leadId);
        return { summary };
    }

    @Patch('ai/summary/:leadId')
    async saveManualSummary(@Param('leadId') leadId: string, @Body('summary') summary: string) {
        return this.aiService.saveManualSummary(leadId, summary);
    }
}
