import { Controller, Post, Get, Put, Body, Query, Param, HttpException, HttpStatus } from '@nestjs/common';
import { AiAssessmentService } from './ai-assessment.service';
import { RegisterParticipantDto } from './dto/register-participant.dto';
import { Public } from '../auth/public.decorator';

@Public()
@Controller('ai-assessment')
export class AiAssessmentController {
    constructor(private readonly aiAssessmentService: AiAssessmentService) { }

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
}
