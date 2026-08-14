import { Controller, Post, Get, Put, Body, Query, Param, HttpException, HttpStatus, UseInterceptors, UploadedFile, Res } from '@nestjs/common';
import { AiAssessmentService } from './ai-assessment.service';
import { RegisterParticipantDto } from './dto/register-participant.dto';
import { Public } from '../auth/public.decorator';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';
import { AiAssessmentAnalyticsService } from './ai-assessment-analytics.service';
import { AiAssessmentConsolidationService } from './ai-assessment-consolidation.service';
import { AiAssessmentOpportunityService } from './ai-assessment-opportunity.service';
import { DashboardDataDto } from './dto/dashboard-data.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import { AiAssessmentAudioService } from './ai-assessment-audio.service';
import { AiAssessmentPdfService } from './ai-assessment-pdf.service';
import { ConfigurationService } from '../configuration/configuration.service';

@Controller('ai-assessment')
export class AiAssessmentController {
    constructor(
        private readonly aiAssessmentService: AiAssessmentService,
        private readonly analyticsService: AiAssessmentAnalyticsService,
        private readonly audioService: AiAssessmentAudioService,
        private readonly pdfService: AiAssessmentPdfService,
        private readonly consolidationService: AiAssessmentConsolidationService,
        private readonly opportunityService: AiAssessmentOpportunityService,
        private readonly configService: ConfigurationService
    ) { }

    @Public()
    @Post('audio-to-text')
    @UseInterceptors(FileInterceptor('file'))
    async audioToText(@UploadedFile() file: Express.Multer.File) {
        if (!file) throw new HttpException('Arquivo de áudio é obrigatório', HttpStatus.BAD_REQUEST);
        const text = await this.audioService.transcribeAudio(file);
        return { text };
    }

    @Public()
    @Post('register')
    async register(@Body() dto: RegisterParticipantDto) {
        return this.aiAssessmentService.registerParticipant(dto);
    }

    @Public()
    @Get('interview')
    async getInterview(@Query('token') token: string) {
        if (!token) throw new HttpException('Token é obrigatório', HttpStatus.BAD_REQUEST);
        return this.aiAssessmentService.getParticipantByToken(token);
    }

    @Public()
    @Put('participant/:id')
    async updateParticipant(@Param('id') id: string, @Body() dto: Partial<RegisterParticipantDto>) {
        return this.aiAssessmentService.updateParticipant(id, dto);
    }

    @Public()
    @Post('interview/:id/chat')
    async sendChat(@Param('id') id: string, @Body('message') message: string) {
        if (!message) throw new HttpException('Mensagem é obrigatória', HttpStatus.BAD_REQUEST);
        return this.aiAssessmentService.chatInteraction(id, message);
    }

    @Public()
    @Post('interview/:id/complete')
    async complete(@Param('id') id: string) {
        return this.aiAssessmentService.completeInterview(id);
    }

    @Public()
    @Get('interview/:id/summary')
    async getSummary(@Param('id') id: string) {
        return this.aiAssessmentService.getInterviewSummary(id);
    }

    // --- ENDPOINTS ANALÍTICOS (EXECUTIVOS) ---

    @RequirePermissions('ai_assessment.executive_view')
    @Get('analytics/dashboard')
    async getDashboard() {
        return this.analyticsService.getDashboardData();
    }

    @RequirePermissions('ai_assessment.executive_view')
    @Get('analytics/audit')
    async getAudit(@Query('search') search: string, @Query('page') page: number) {
        return this.analyticsService.getAuditInterviews(search, page);
    }

    @RequirePermissions('ai_assessment.executive_view')
    @Get('analytics/pains')
    async getAuditPains(@Query('search') search: string, @Query('page') page: number) {
        return this.analyticsService.getAuditPains(search, Number(page || 1));
    }

    @RequirePermissions('ai_assessment.executive_view')
    @Get('analytics/opportunities')
    async getAuditOpportunities(@Query('search') search: string, @Query('page') page: number) {
        return this.analyticsService.getAuditOpportunities(search, Number(page || 1));
    }

    @RequirePermissions('ai_assessment.executive_view')
    @Get('analytics/interview/:id/messages')
    async getInterviewMessages(@Param('id') id: string) {
        return this.analyticsService.getInterviewMessages(id);
    }

    @RequirePermissions('ai_assessment.executive_view')
    @Post('analytics/chat')
    async strategicChat(@Body('question') question: string) {
        if (!question) throw new HttpException('Pergunta é obrigatória', HttpStatus.BAD_REQUEST);
        const data = await this.analyticsService.getDashboardData();
        return this.analyticsService.getStrategicChatResponse(question, data);
    }

    @RequirePermissions('ai_assessment.executive_view')
    @Post('analytics/interview/:id/reprocess')
    async reprocess(@Param('id') id: string) {
        return this.aiAssessmentService.reprocessInterview(id);
    }

    @RequirePermissions('ai_assessment.executive_view')
    @Post('analytics/interview/:id/resend-invite')
    async resendInvite(@Param('id') id: string) {
        return this.aiAssessmentService.resendInvite(id);
    }

    @RequirePermissions('ai_assessment.executive_admin')
    @Post('analytics/interview/:id/delete')
    async deleteInterview(@Param('id') id: string) {
        // Usando POST com /delete pois a exclusão tem regras de negócio (e não um DELETE REST puro simples)
        return this.aiAssessmentService.deleteInterview(id);
    }

    @RequirePermissions('ai_assessment.executive_admin')
    @Post('admin/clear-all-data')
    async clearAllData() {
        return this.aiAssessmentService.clearAllDataExceptInterviews();
    }

    @RequirePermissions('ai_assessment.executive_admin')
    @Post('admin/hard-reset')
    async hardReset() {
        return this.aiAssessmentService.hardResetEverything();
    }

    @RequirePermissions('ai_assessment.executive_admin')
    @Post('admin/reprocess-all')
    async reprocessAll() {
        return this.aiAssessmentService.reprocessAllInterviews();
    }

    @RequirePermissions('ai_assessment.executive_admin')
    @Get('admin/export-interviews')
    async exportInterviews() {
        const md = await this.aiAssessmentService.exportInterviewsMd();
        return { content: md };
    }

    @RequirePermissions('ai_assessment.executive_admin')
    @Post('admin/consolidate')
    async consolidateReports() {
        const result = await this.consolidationService.runConsolidation();
        return result;
    }

    @RequirePermissions('ai_assessment.executive_view')
    @Post('admin/opportunities/:id/detail')
    async generateOpportunityDetail(@Param('id') opportunityId: string) {
        return this.opportunityService.generateOpportunityDetail(opportunityId);
    }

    @RequirePermissions('ai_assessment.executive_admin')
    @Get('admin/export-interviews-json')
    async exportInterviewsJson() {
        const data = await this.aiAssessmentService.exportInterviewsJson();
        return data;
    }

    @RequirePermissions('ai_assessment.executive_admin')
    @Post('admin/import-chats')
    @UseInterceptors(FileInterceptor('file'))
    async importChats(@UploadedFile() file: Express.Multer.File) {
        if (!file) throw new HttpException('Arquivo é obrigatório', HttpStatus.BAD_REQUEST);
        return this.aiAssessmentService.importInterviews(file.buffer);
    }

    @RequirePermissions('ai_assessment.executive_admin')
    @Get('admin/export-report-pdf')
    async exportPdf(@Res() res: any) {
        try {
            const buffer = await this.pdfService.generateExecutiveReportPdf();
            res.set({
                'Content-Type': 'application/pdf',
                'Content-Disposition': 'attachment; filename="Relatorio_Executivo_AI_Assessment.pdf"',
                'Content-Length': buffer.length,
            });
            res.end(buffer);
        } catch (e) {
            throw new HttpException('Erro ao gerar PDF', HttpStatus.INTERNAL_SERVER_ERROR);
        }
    }

    @RequirePermissions('ai_assessment.executive_admin')
    @Get('admin/settings')
    async getSettings() {
        const showMaturityVal = await this.configService.getValue('ai_assessment', 'show_maturity_in_ia');
        const showJourneysVal = await this.configService.getValue('ai_assessment', 'show_journeys_in_ia');
        
        const showKpiInterviews = await this.configService.getValue('ai_assessment', 'show_kpi_interviews');
        const showKpiAreas = await this.configService.getValue('ai_assessment', 'show_kpi_areas');
        const showKpiPains = await this.configService.getValue('ai_assessment', 'show_kpi_pains');
        const showKpiOpportunities = await this.configService.getValue('ai_assessment', 'show_kpi_opportunities');
        const showKpiQuickWins = await this.configService.getValue('ai_assessment', 'show_kpi_quick_wins');
        const showKpiRoi = await this.configService.getValue('ai_assessment', 'show_kpi_roi');
        const showKpiHoursSaved = await this.configService.getValue('ai_assessment', 'show_kpi_hours_saved');
        const showFinancialNumbers = await this.configService.getValue('ai_assessment', 'show_financial_numbers');

        return {
            showMaturity: showMaturityVal === 'true',
            showJourneys: showJourneysVal !== 'false',
            showKpiInterviews: showKpiInterviews !== 'false',
            showKpiAreas: showKpiAreas !== 'false',
            showKpiPains: showKpiPains !== 'false',
            showKpiOpportunities: showKpiOpportunities !== 'false',
            showKpiQuickWins: showKpiQuickWins !== 'false',
            showKpiRoi: showKpiRoi !== 'false',
            showKpiHoursSaved: showKpiHoursSaved !== 'false',
            showFinancialNumbers: showFinancialNumbers !== 'false',
        };
    }

    @RequirePermissions('ai_assessment.executive_admin')
    @Post('admin/settings')
    async updateSettings(@Body() settings: any) {
        await this.configService.saveConfig('ai_assessment', [
            { settingKey: 'show_maturity_in_ia', value: settings.showMaturity ? 'true' : 'false' },
            { settingKey: 'show_journeys_in_ia', value: settings.showJourneys !== undefined ? (settings.showJourneys ? 'true' : 'false') : 'true' },
            { settingKey: 'show_kpi_interviews', value: settings.showKpiInterviews !== undefined ? (settings.showKpiInterviews ? 'true' : 'false') : 'true' },
            { settingKey: 'show_kpi_areas', value: settings.showKpiAreas !== undefined ? (settings.showKpiAreas ? 'true' : 'false') : 'true' },
            { settingKey: 'show_kpi_pains', value: settings.showKpiPains !== undefined ? (settings.showKpiPains ? 'true' : 'false') : 'true' },
            { settingKey: 'show_kpi_opportunities', value: settings.showKpiOpportunities !== undefined ? (settings.showKpiOpportunities ? 'true' : 'false') : 'true' },
            { settingKey: 'show_kpi_quick_wins', value: settings.showKpiQuickWins !== undefined ? (settings.showKpiQuickWins ? 'true' : 'false') : 'true' },
            { settingKey: 'show_kpi_roi', value: settings.showKpiRoi !== undefined ? (settings.showKpiRoi ? 'true' : 'false') : 'true' },
            { settingKey: 'show_kpi_hours_saved', value: settings.showKpiHoursSaved !== undefined ? (settings.showKpiHoursSaved ? 'true' : 'false') : 'true' },
            { settingKey: 'show_financial_numbers', value: settings.showFinancialNumbers !== undefined ? (settings.showFinancialNumbers ? 'true' : 'false') : 'true' }
        ], '00000000-0000-0000-0000-000000000000');
        return { success: true };
    }
}
