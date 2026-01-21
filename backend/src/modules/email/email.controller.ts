import { Controller, Get, Post, Body, Param, Delete, Put, Query, UseGuards, Request, BadRequestException } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { EmailService } from './email.service';
import { CreateEmailTemplateDto } from './dto/create-email-template.dto';
import { UpdateEmailTemplateDto } from './dto/update-email-template.dto';
import { SendEmailDto } from './dto/send-email.dto';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery } from '@nestjs/swagger';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { CreateEmailHeaderDto, UpdateEmailHeaderDto, CreateEmailFooterDto, UpdateEmailFooterDto, CreateBlocklistDto } from './dto/email-extras.dto';

@ApiTags('Email')
@Controller({ path: 'email', version: '1' })
export class EmailController {
    constructor(private readonly emailService: EmailService) { }

    // --- Templates ---
    @Post('templates')
    @ApiOperation({ summary: 'Create email template' })
    createTemplate(@Body() dto: CreateEmailTemplateDto) {
        return this.emailService.createTemplate(dto);
    }

    @Get('templates')
    @ApiOperation({ summary: 'List all templates' })
    findAllTemplates() {
        return this.emailService.findAllTemplates();
    }

    @Put('templates/:id')
    @ApiOperation({ summary: 'Update email template' })
    updateTemplate(@Param('id') id: string, @Body() dto: UpdateEmailTemplateDto) {
        return this.emailService.updateTemplate(id, dto);
    }

    @Delete('templates/:id')
    @ApiOperation({ summary: 'Delete email template' })
    removeTemplate(@Param('id') id: string) {
        return this.emailService.removeTemplate(id);
    }

    // --- Headers ---
    @Get('headers')
    @ApiOperation({ summary: 'List all headers' })
    findAllHeaders() {
        return this.emailService.findAllHeaders();
    }

    @Post('headers')
    @ApiOperation({ summary: 'Create header' })
    createHeader(@Body() dto: CreateEmailHeaderDto) {
        return this.emailService.createHeader(dto);
    }

    @Put('headers/:id')
    @ApiOperation({ summary: 'Update header' })
    updateHeader(@Param('id') id: string, @Body() dto: UpdateEmailHeaderDto) {
        return this.emailService.updateHeader(id, dto);
    }

    @Delete('headers/:id')
    @ApiOperation({ summary: 'Delete header' })
    removeHeader(@Param('id') id: string) {
        return this.emailService.removeHeader(id);
    }

    // --- Footers ---
    @Get('footers')
    @ApiOperation({ summary: 'List all footers' })
    findAllFooters() {
        return this.emailService.findAllFooters();
    }

    @Post('footers')
    @ApiOperation({ summary: 'Create footer' })
    createFooter(@Body() dto: CreateEmailFooterDto) {
        return this.emailService.createFooter(dto);
    }

    @Put('footers/:id')
    @ApiOperation({ summary: 'Update footer' })
    updateFooter(@Param('id') id: string, @Body() dto: UpdateEmailFooterDto) {
        return this.emailService.updateFooter(id, dto);
    }

    @Delete('footers/:id')
    @ApiOperation({ summary: 'Delete footer' })
    removeFooter(@Param('id') id: string) {
        return this.emailService.removeFooter(id);
    }

    // --- Blocklist & Logs ---
    @Get('blocklist')
    @ApiOperation({ summary: 'Get blocked emails' })
    getBlocklist(@Query() query: PaginationDto) {
        return this.emailService.getBlocklist(query);
    }

    @Post('blocklist')
    @UseGuards(JwtAuthGuard)
    @ApiOperation({ summary: 'Block an email' })
    blockEmail(@Body() dto: CreateBlocklistDto, @Request() req: any) {
        return this.emailService.blockEmail(dto, req.user?.id, req.user?.fullName);
    }

    @Delete('blocklist/:id')
    @UseGuards(JwtAuthGuard)
    @ApiOperation({ summary: 'Unblock an email' })
    unblockEmail(@Param('id') id: string, @Request() req: any) {
        return this.emailService.unblockEmail(id, req.user?.id, req.user?.fullName);
    }

    @Get('logs')
    @ApiOperation({ summary: 'Get email logs' })
    getLogs(@Query() query: PaginationDto) {
        return this.emailService.getLogs(query);
    }

    // --- Actions ---
    @Post('send')
    @UseGuards(JwtAuthGuard)
    @ApiOperation({ summary: 'Send an email manually (for testing or internal use)' })
    @ApiResponse({ status: 201, description: 'Email sent' })
    async sendEmail(@Body() dto: SendEmailDto) {
        // Module origin hardcoded as 'manual_api' for now
        await this.emailService.sendEmail(dto.to, dto.subject, dto.templateKey, dto.context, 'manual_api');
        return { message: 'Email sent successfully' };
    }
    @Get('unsubscribe/check')
    @ApiOperation({ summary: 'Verify unsubscribe token' })
    checkUnsubscribeToken(@Query('token') token: string) {
        if (!token) throw new BadRequestException('Token is required');
        const email = this.emailService.verifyUnsubscribeToken(token);
        return { email, valid: true };
    }

    @Post('unsubscribe/confirm')
    @ApiOperation({ summary: 'Confirm unsubscribe' })
    async confirmUnsubscribe(@Body('token') token: string) {
        const email = this.emailService.verifyUnsubscribeToken(token);
        // Block logic (System user)
        return this.emailService.blockEmail({ email, reason: 'User requested unsubscribe' }, 'system-unsubscribe', 'System (Unsubscribe)');
    }

    @Post('unsubscribe/request')
    @ApiOperation({ summary: 'Request unsubscribe link via email' })
    async requestUnsubscribe(@Body('email') email: string) {
        // Send email logic would go here, for now just returning success or token for dev
        // In prod, sending email is better
        await this.emailService.sendEmail(email, 'Unsubscribe Request', '', { body: 'Click here to unsubscribe: {{unsubscribe_url}}' });
        return { message: 'If the email exists, an unsubscribe link has been sent.' };
    }
}
