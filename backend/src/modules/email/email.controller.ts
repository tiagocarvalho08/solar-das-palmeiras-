/** Última modificação: 2026-04-22 14:43 */
import { Controller, Get, Post, Body, Param, Delete, Put, Query, Request, BadRequestException } from '@nestjs/common';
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
    createTemplate(@Body() dto: CreateEmailTemplateDto, @Request() req: any) {
        return this.emailService.createTemplate(dto, { id: req.user?.id, name: req.user?.fullName });
    }

    @Get('templates')
    @ApiOperation({ summary: 'List all templates' })
    findAllTemplates() {
        return this.emailService.findAllTemplates();
    }

    @Put('templates/:id')
    @ApiOperation({ summary: 'Update email template' })
    updateTemplate(@Param('id') id: string, @Body() dto: UpdateEmailTemplateDto, @Request() req: any) {
        return this.emailService.updateTemplate(id, dto, { id: req.user?.id, name: req.user?.fullName });
    }

    @Delete('templates/:id')
    @ApiOperation({ summary: 'Delete email template' })
    removeTemplate(@Param('id') id: string, @Request() req: any) {
        return this.emailService.removeTemplate(id, { id: req.user?.id, name: req.user?.fullName });
    }

    // --- Headers ---
    @Get('headers')
    @ApiOperation({ summary: 'List all headers' })
    findAllHeaders() {
        return this.emailService.findAllHeaders();
    }

    @Post('headers')
    @ApiOperation({ summary: 'Create header' })
    createHeader(@Body() dto: CreateEmailHeaderDto, @Request() req: any) {
        return this.emailService.createHeader(dto, { id: req.user?.id, name: req.user?.fullName });
    }

    @Put('headers/:id')
    @ApiOperation({ summary: 'Update header' })
    updateHeader(@Param('id') id: string, @Body() dto: UpdateEmailHeaderDto, @Request() req: any) {
        return this.emailService.updateHeader(id, dto, { id: req.user?.id, name: req.user?.fullName });
    }

    @Delete('headers/:id')
    @ApiOperation({ summary: 'Delete header' })
    removeHeader(@Param('id') id: string, @Request() req: any) {
        return this.emailService.removeHeader(id, { id: req.user?.id, name: req.user?.fullName });
    }

    // --- Footers ---
    @Get('footers')
    @ApiOperation({ summary: 'List all footers' })
    findAllFooters() {
        return this.emailService.findAllFooters();
    }

    @Post('footers')
    @ApiOperation({ summary: 'Create footer' })
    createFooter(@Body() dto: CreateEmailFooterDto, @Request() req: any) {
        return this.emailService.createFooter(dto, { id: req.user?.id, name: req.user?.fullName });
    }

    @Put('footers/:id')
    @ApiOperation({ summary: 'Update footer' })
    updateFooter(@Param('id') id: string, @Body() dto: UpdateEmailFooterDto, @Request() req: any) {
        return this.emailService.updateFooter(id, dto, { id: req.user?.id, name: req.user?.fullName });
    }

    @Delete('footers/:id')
    @ApiOperation({ summary: 'Delete footer' })
    removeFooter(@Param('id') id: string, @Request() req: any) {
        return this.emailService.removeFooter(id, { id: req.user?.id, name: req.user?.fullName });
    }

    // --- Blocklist & Logs ---
    @Get('blocklist')
    @ApiOperation({ summary: 'Get blocked emails' })
    getBlocklist(@Query() query: PaginationDto) {
        return this.emailService.getBlocklist(query);
    }

    @Post('blocklist')
    @ApiOperation({ summary: 'Block an email' })
    blockEmail(@Body() dto: CreateBlocklistDto, @Request() req: any) {
        return this.emailService.blockEmail(dto, req.user?.id, req.user?.fullName);
    }

    @Delete('blocklist/:id')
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

    @Post('webhooks/resend')
    @ApiOperation({ summary: 'Resend Webhook' })
    async handleResendWebhook(@Request() req: any, @Body() body: any) {
        const signature = req.headers['svix-signature'];
        if (!signature) {
            throw new BadRequestException('Missing svix signature');
        }
        return this.emailService.handleResendWebhook(body, signature);
    }
}
