import { Controller, Post, Get, Put, Body, Query, Param, HttpException, HttpStatus } from '@nestjs/common';
import { AiAssessmentService } from './ai-assessment.service';
import { RegisterParticipantDto } from './dto/register-participant.dto';
import { Public } from '../auth/public.decorator';
import { RequirePermissions } from '../../common/decorators/require-permissions.decorator';
import { AiAssessmentAnalyticsService } from './ai-assessment-analytics.service';
import { DashboardDataDto } from './dto/dashboard-data.dto';

@Controller('ai-assessment')
export class AiAssessmentController {
    constructor(
        private readonly aiAssessmentService: AiAssessmentService,
        private readonly analyticsService: AiAssessmentAnalyticsService
    ) { }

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
}
