/** Última modificação: 2026-04-22 14:43 */
import { Injectable, OnModuleInit, Logger, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { ConfigurationService } from '../configuration/configuration.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, MoreThanOrEqual, In } from 'typeorm';
import { EmailTemplate } from './email-template.entity';
import { EmailHeader } from './email-header.entity';
import { EmailFooter } from './email-footer.entity';
import { EmailLog } from './email-log.entity';
import { EmailBlocklist } from './email-blocklist.entity';
import { CreateEmailTemplateDto } from './dto/create-email-template.dto';
import { UpdateEmailTemplateDto } from './dto/update-email-template.dto';
import { CreateEmailHeaderDto, UpdateEmailHeaderDto, CreateEmailFooterDto, UpdateEmailFooterDto, CreateBlocklistDto } from './dto/email-extras.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { Cron, CronExpression } from '@nestjs/schedule';
import * as nodemailer from 'nodemailer';
import * as jwt from 'jsonwebtoken';
import juice from 'juice';
import { AuditService } from '../audit/audit.service';
import { BackgroundJobsService } from '../background-jobs/background-jobs.service';
import { Resend } from 'resend';

@Injectable()
export class EmailService implements OnModuleInit {
    private readonly logger = new Logger(EmailService.name);

    constructor(
        private readonly configService: ConfigurationService,
        private readonly bgJobsService: BackgroundJobsService,
        @InjectRepository(EmailTemplate)
        private templateRepo: Repository<EmailTemplate>,
        @InjectRepository(EmailHeader)
        private headerRepo: Repository<EmailHeader>,
        @InjectRepository(EmailFooter)
        private footerRepo: Repository<EmailFooter>,
        @InjectRepository(EmailLog)
        private logRepo: Repository<EmailLog>,
        @InjectRepository(EmailBlocklist)
        private blocklistRepo: Repository<EmailBlocklist>,
        private auditService: AuditService,
    ) { }

    onModuleInit() {
        this.configService.registerModule({
            key: 'email',
            labelI18nKey: 'email:config.title',
            icon: 'Mail',
            category: 'system',
            items: [
                { key: 'is_active', type: 'boolean', labelI18nKey: 'email:config.is_active', defaultValue: 'true', scope: 'GLOBAL' },
                { key: 'max_emails_per_month', type: 'number', labelI18nKey: 'email:config.max_emails_per_month', defaultValue: '30000', scope: 'GLOBAL' },
                { key: 'max_emails_per_day', type: 'number', labelI18nKey: 'email:config.max_emails_per_day', defaultValue: '1000', scope: 'GLOBAL' },
                { key: 'max_emails_per_minute', type: 'number', labelI18nKey: 'email:config.max_emails_per_minute', defaultValue: '60', scope: 'GLOBAL' },
                { key: 'send_interval_ms', type: 'number', labelI18nKey: 'email:config.send_interval_ms', defaultValue: '1000', scope: 'GLOBAL' },

                { key: 'provider', type: 'select', labelI18nKey: 'email:config.provider', options: ['SMTP', 'RESEND'], defaultValue: 'SMTP', scope: 'GLOBAL' },
                { key: 'sender_name', type: 'text', labelI18nKey: 'email:config.sender_name', scope: 'GLOBAL' },
                { key: 'sender_email', type: 'email', labelI18nKey: 'email:config.sender_email', scope: 'GLOBAL' },

                // SMTP Settings
                { key: 'smtp_host', type: 'text', labelI18nKey: 'email:config.smtp_host', scope: 'GLOBAL', condition: { key: 'provider', operator: 'eq', value: 'SMTP' } },
                { key: 'smtp_port', type: 'number', labelI18nKey: 'email:config.smtp_port', defaultValue: '587', scope: 'GLOBAL', condition: { key: 'provider', operator: 'eq', value: 'SMTP' } },
                { key: 'smtp_user', type: 'text', labelI18nKey: 'email:config.smtp_user', scope: 'GLOBAL', condition: { key: 'provider', operator: 'eq', value: 'SMTP' } },
                { key: 'smtp_pass', type: 'password', labelI18nKey: 'email:config.smtp_pass', scope: 'GLOBAL', condition: { key: 'provider', operator: 'eq', value: 'SMTP' } },
                { key: 'smtp_secure', type: 'boolean', labelI18nKey: 'email:config.smtp_secure', descriptionI18nKey: 'email:config.smtp_secure_help', defaultValue: 'true', scope: 'GLOBAL', condition: { key: 'provider', operator: 'eq', value: 'SMTP' } },

                // Resend Settings
                { key: 'resend_apikey', type: 'password', labelI18nKey: 'email:config.resend_apikey', scope: 'GLOBAL', condition: { key: 'provider', operator: 'eq', value: 'RESEND' } },
            ]
        });

        this.bgJobsService.registerHandler('email_send', {
            handle: async (payload: any) => {
                await this.processEmailJob(payload);
            }
        });

        this.logger.log('Email configuration and background handler registered.');
    }

    // --- Templates CRUD ---

    async createTemplate(dto: CreateEmailTemplateDto, user?: any): Promise<EmailTemplate> {
        // Validate duplicates
        const existing = await this.templateRepo.findOneBy({ name: dto.name });
        if (existing) throw new BadRequestException('Template name already exists');
        const template = await this.templateRepo.save(this.templateRepo.create(dto));

        await this.auditService.registerEvent({
            operation: 'CREATE_EMAIL_TEMPLATE',
            moduleName: 'email',
            user,
            detail: { name: template.name, id: template.id }
        });

        return template;
    }

    async findAllTemplates(): Promise<EmailTemplate[]> {
        return this.templateRepo.find({
            order: { name: 'ASC' },
            relations: ['header', 'footer']
        });
    }

    async findTemplateByKey(name: string): Promise<EmailTemplate | null> {
        return this.templateRepo.findOne({
            where: { name, active: true },
            relations: ['header', 'footer']
        });
    }

    async updateTemplate(id: string, dto: UpdateEmailTemplateDto, user?: any): Promise<EmailTemplate> {
        await this.templateRepo.update(id, dto);
        const template = await this.templateRepo.findOneBy({ id: id }) as EmailTemplate;

        await this.auditService.registerEvent({
            operation: 'UPDATE_EMAIL_TEMPLATE',
            moduleName: 'email',
            user,
            detail: { id, name: template.name, ...dto }
        });

        return template;
    }

    async removeTemplate(id: string, user?: any): Promise<void> {
        const template = await this.templateRepo.findOneBy({ id });
        if (template) {
            await this.templateRepo.delete(id);
            await this.auditService.registerEvent({
                operation: 'DELETE_EMAIL_TEMPLATE',
                moduleName: 'email',
                user,
                detail: { id, name: template.name }
            });
        }
    }

    // --- Headers & Footers CRUD ---

    async findAllHeaders(): Promise<EmailHeader[]> {
        return this.headerRepo.find({ order: { name: 'ASC' } });
    }

    async createHeader(dto: CreateEmailHeaderDto, user?: any): Promise<EmailHeader> {
        const header = await this.headerRepo.save(this.headerRepo.create(dto));
        await this.auditService.registerEvent({
            operation: 'CREATE_EMAIL_HEADER',
            moduleName: 'email',
            user,
            detail: { name: header.name, id: header.id }
        });
        return header;
    }

    async updateHeader(id: string, dto: UpdateEmailHeaderDto, user?: any): Promise<EmailHeader> {
        await this.headerRepo.update(id, dto);
        const header = await this.headerRepo.findOneBy({ id }) as EmailHeader;
        await this.auditService.registerEvent({
            operation: 'UPDATE_EMAIL_HEADER',
            moduleName: 'email',
            user,
            detail: { id, name: header.name }
        });
        return header;
    }

    async removeHeader(id: string, user?: any): Promise<void> {
        const header = await this.headerRepo.findOneBy({ id });
        if (header) {
            await this.headerRepo.delete(id);
            await this.auditService.registerEvent({
                operation: 'DELETE_EMAIL_HEADER',
                moduleName: 'email',
                user,
                detail: { id, name: header.name }
            });
        }
    }

    async findAllFooters(): Promise<EmailFooter[]> {
        return this.footerRepo.find({ order: { name: 'ASC' } });
    }

    async createFooter(dto: CreateEmailFooterDto, user?: any): Promise<EmailFooter> {
        const footer = await this.footerRepo.save(this.footerRepo.create(dto));
        await this.auditService.registerEvent({
            operation: 'CREATE_EMAIL_FOOTER',
            moduleName: 'email',
            user,
            detail: { name: footer.name, id: footer.id }
        });
        return footer;
    }

    async updateFooter(id: string, dto: UpdateEmailFooterDto, user?: any): Promise<EmailFooter> {
        await this.footerRepo.update(id, dto);
        const footer = await this.footerRepo.findOneBy({ id }) as EmailFooter;
        await this.auditService.registerEvent({
            operation: 'UPDATE_EMAIL_FOOTER',
            moduleName: 'email',
            user,
            detail: { id, name: footer.name }
        });
        return footer;
    }

    async removeFooter(id: string, user?: any): Promise<void> {
        const footer = await this.footerRepo.findOneBy({ id });
        if (footer) {
            await this.footerRepo.delete(id);
            await this.auditService.registerEvent({
                operation: 'DELETE_EMAIL_FOOTER',
                moduleName: 'email',
                user,
                detail: { id, name: footer.name }
            });
        }
    }

    // --- Blocklist & Logs ---

    async getBlocklist(pagination: PaginationDto) {
        const { page = 1, limit = 10 } = pagination;
        const [data, total] = await this.blocklistRepo.findAndCount({
            skip: (page - 1) * limit,
            take: limit,
            order: { createdAt: 'DESC' }
        });
        return { data, meta: { total, page, limit, lastPage: Math.ceil(total / limit) } };
    }

    async blockEmail(dto: CreateBlocklistDto, userId?: string, userName?: string): Promise<EmailBlocklist> {
        const existing = await this.blocklistRepo.findOneBy({ email: dto.email });
        if (existing) throw new BadRequestException('Email already blocked');
        const blocked = await this.blocklistRepo.save(this.blocklistRepo.create(dto));

        await this.auditService.registerEvent({
            operation: 'EMAIL_BLOCKED',
            moduleName: 'email',
            user: userId ? { id: userId, name: userName } : undefined,
            detail: { email: dto.email, reason: dto.reason }
        });

        return blocked;
    }

    async unblockEmail(id: string, userId?: string, userName?: string): Promise<void> {
        const blocked = await this.blocklistRepo.findOneBy({ id });
        if (blocked) {
            await this.blocklistRepo.delete(id);
            await this.auditService.registerEvent({
                operation: 'EMAIL_UNBLOCKED',
                moduleName: 'email',
                user: userId ? { id: userId, name: userName } : undefined,
                detail: { email: blocked.email }
            });
        }
    }

    // --- Unsubscribe Logic ---

    private getJwtSecret(): string {
        return process.env.JWT_SECRET || 'super-secret-key';
    }

    getUnsubscribeToken(email: string): string {
        // Valid for 7 days
        return jwt.sign({ email, type: 'unsubscribe' }, this.getJwtSecret(), { expiresIn: '7d' });
    }

    verifyUnsubscribeToken(token: string): string {
        try {
            const decoded: any = jwt.verify(token, this.getJwtSecret());
            if (decoded.type !== 'unsubscribe' || !decoded.email) {
                throw new Error('Invalid token type');
            }
            return decoded.email;
        } catch (e) {
            throw new BadRequestException('Invalid or expired unsubscribe token');
        }
    }

    async getLogs(pagination: PaginationDto) {
        const { page = 1, limit = 10, filters } = pagination;
        const query = this.logRepo.createQueryBuilder('log');

        if (filters?.destinatario) {
            query.andWhere('log.recipient ILIKE :recipient', { recipient: `%${filters.destinatario}%` });
        }
        if (filters?.status) {
            query.andWhere('log.status = :status', { status: filters.status });
        }
        if (filters?.module) {
            query.andWhere('log.moduleOrigin = :module', { module: filters.module });
        }
        // Date range if needed

        query.orderBy('log.createdAt', 'DESC');
        query.skip((page - 1) * limit).take(limit);

        const [data, total] = await query.getManyAndCount();
        return { data, meta: { total, page, limit, lastPage: Math.ceil(total / limit) } };
    }

    // --- Sending Logic ---

    async sendEmail(to: string, subject: string, templateKey: string | undefined, context: any, moduleOrigin?: string, attachments?: any[]) {
        this.logger.log(`Attempting to send email to ${to} using template ${templateKey}`);

        // 1. Load Configuration
        const configItems = await this.configService.getModuleConfig('email', '');
        const getVal = (key: string) => configItems?.find(i => i.key === key)?.value;

        const isActive = getVal('is_active') !== 'false';

        if (!isActive) {
            this.logger.warn(`Email sending is disabled by configuration.`);
            await this.logEmail(to, subject, 'ERROR', null, 'Falha: O envio de e-mails está desativado na governança.', moduleOrigin);
            throw new BadRequestException('Falha: O envio de e-mails está desativado na governança.');
        }

        // 2. Check Blocklist
        const blocked = await this.blocklistRepo.findOneBy({ email: to });
        if (blocked) {
            this.logger.warn(`Email ${to} is blocked. Reason: ${blocked.reason}`);
            await this.logEmail(to, subject, 'BLOCKED', 'N/A', `Blocked: ${blocked.reason}`, moduleOrigin);
            throw new BadRequestException('errors.emailBlocked');
        }

        // 3. Enqueue in Background Jobs
        const log = await this.logRepo.save({
            recipient: to,
            subject,
            status: 'PENDING',
            moduleOrigin,
            metadata: { templateKey, context, attachments }
        });

        await this.bgJobsService.enqueue('email_send', {
            logId: log.id,
            to,
            subject,
            templateKey,
            context,
            moduleOrigin,
            attachments
        });

        return log;
    }

    async processEmailJob(payload: any) {
        const { logId, to, subject, templateKey, context, moduleOrigin, attachments } = payload;
        
        this.logger.log(`Processing background email job for ${to}`);

        const configItems = await this.configService.getModuleConfig('email', '');
        const getVal = (key: string) => configItems?.find(i => i.key === key)?.value;

        const isActive = getVal('is_active') !== 'false';
        const maxMonth = parseInt(getVal('max_emails_per_month') || '30000');
        const maxDay = parseInt(getVal('max_emails_per_day') || '1000');
        const maxMinute = parseInt(getVal('max_emails_per_minute') || '60');
        const sendIntervalMs = parseInt(getVal('send_interval_ms') || '1000');

        if (!isActive) {
            await this.logRepo.update(logId, { status: 'ERROR', errorMessage: 'Falha: O envio de e-mails está desativado na governança.' });
            throw new Error('Email sending is disabled by configuration.');
        }

        // Validar limite mensal
        const startOfMonth = new Date();
        startOfMonth.setDate(1);
        startOfMonth.setHours(0, 0, 0, 0);
        const sentThisMonth = await this.logRepo.count({
            where: {
                status: In(['SENT', 'DELIVERED']),
                createdAt: MoreThanOrEqual(startOfMonth)
            }
        });

        if (sentThisMonth >= maxMonth) {
            await this.logRepo.update(logId, { status: 'WAITING', errorMessage: `Limite mensal de e-mails atingido (${maxMonth}).` });
            return;
        }

        // Validar limite diário
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);
        const sentToday = await this.logRepo.count({
            where: {
                status: In(['SENT', 'DELIVERED']),
                createdAt: MoreThanOrEqual(startOfDay)
            }
        });

        if (sentToday >= maxDay) {
            await this.logRepo.update(logId, { status: 'WAITING', errorMessage: `Limite diário de e-mails atingido (${maxDay}).` });
            return;
        }

        // Validar limite por minuto
        const oneMinuteAgo = new Date(Date.now() - 60000);
        const sentLastMinute = await this.logRepo.count({
            where: {
                status: In(['SENT', 'DELIVERED']),
                createdAt: MoreThanOrEqual(oneMinuteAgo)
            }
        });

        if (sentLastMinute >= maxMinute) {
            await this.logRepo.update(logId, { status: 'WAITING', errorMessage: `Limite de e-mails por minuto atingido (${maxMinute}).` });
            return;
        }

        const provider = getVal('provider') || 'SMTP';
        const senderName = getVal('sender_name') || 'No Reply';
        const senderEmail = getVal('sender_email') || 'noreply@example.com';

        let finalBody = '';
        let finalSubject = subject;

        if (templateKey) {
            const template = await this.findTemplateByKey(templateKey);
            if (template) {
                finalSubject = template.subject || subject;
                finalSubject = this.replaceVariables(finalSubject, context);

                const unsubscribeToken = this.getUnsubscribeToken(to);
                const baseUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
                const unsubscribeUrl = `${baseUrl}/unsubscribe?token=${unsubscribeToken}`;
                const finalContext = {
                    ...context,
                    unsubscribe_url: unsubscribeUrl,
                    token_unsubscribe: unsubscribeToken
                };

                let headerContent = '';
                if (template.header && template.header.active) {
                    headerContent = this.replaceVariables(template.header.content, finalContext);
                }

                let footerContent = '';
                if (template.footer && template.footer.active) {
                    footerContent = this.replaceVariables(template.footer.content, finalContext);
                }

                const bodyContent = this.replaceVariables(template.body, finalContext);
                finalBody = headerContent + bodyContent + footerContent;
            } else {
                // Fallback: Se o template não existir, usamos o body do context se disponível
                finalBody = context?.body || `Template ${templateKey} not found.`;
            }
        } else {
            finalBody = context?.body || '';
        }

        try {
            let providerEmailId: string | null = null;

            if (provider === 'SMTP') {
                const host = getVal('smtp_host');
                const port = parseInt(getVal('smtp_port') || '587');
                const user = getVal('smtp_user');
                const pass = getVal('smtp_pass');
                const secure = getVal('smtp_secure') === 'true';

                if (!host || !user || !pass) {
                    throw new Error('SMTP Configuration incomplete');
                }

                const transporter = nodemailer.createTransport({
                    host,
                    port,
                    secure: port === 465,
                    auth: { user, pass },
                });

                const htmlBody = this.wrapHtml(finalBody, finalSubject);
                const inlinedHtml = juice(htmlBody);
                const textBody = this.generatePlainText(finalBody);

                await transporter.sendMail({
                    from: `"${senderName}" <${senderEmail}>`,
                    to,
                    subject: finalSubject,
                    html: inlinedHtml,
                    text: textBody,
                    attachments: attachments?.map((a: any) => ({
                        ...a,
                        content: a.content?.type === 'Buffer' ? Buffer.from(a.content.data) : a.content
                    }))
                });

            } else if (provider === 'RESEND') {
                const resendApiKey = getVal('resend_apikey');
                if (!resendApiKey) {
                    throw new Error('Resend Configuration incomplete: API Key is missing.');
                }

                const resend = new Resend(resendApiKey);

                const response = await resend.emails.send({
                    from: `${senderName} <${senderEmail}>`,
                    to,
                    subject: finalSubject,
                    html: this.wrapHtml(finalBody, finalSubject),
                });

                if (response.error) {
                    throw new Error(`Resend Error: ${response.error.message}`);
                }
                
                providerEmailId = response.data?.id || null;
            }

            await this.logRepo.update(logId, {
                status: 'SENT',
                provider,
                providerEmailId: providerEmailId || undefined,
                sentAt: new Date()
            });
            
            this.logger.log(`Email sent to ${to} via background job`);

            if (sendIntervalMs > 0) {
                await new Promise(resolve => setTimeout(resolve, sendIntervalMs));
            }

        } catch (error: any) {
            this.logger.error(`Failed to send email in background job: ${error.message}`);
            await this.logRepo.update(logId, {
                status: 'ERROR',
                errorMessage: error.message,
                provider: provider || 'UNKNOWN'
            });
            throw error;
        }
    }

    private replaceVariables(text: string, context: any): string {
        if (!text || !context) return text;
        let result = text;
        for (const key in context) {
            const val = context[key];
            const regex = new RegExp(`{{${key}}}`, 'g');
            result = result.replace(regex, String(val));
        }
        return result;
    }

    private async logEmail(to: string, subject: string, status: string, provider: string | null, error: string | null, moduleOrigin?: string) {
        await this.logRepo.save({
            recipient: to,
            subject,
            status,
            provider: provider || 'UNKNOWN',
            errorMessage: error || undefined,
            moduleOrigin,
            sentAt: status === 'SENT' ? new Date() : undefined,
        });
    }

    private wrapHtml(content: string, subject: string): string {
        // If it already looks like a full HTML document, return as is
        if (content.includes('<html') && content.includes('<body')) return content;

        return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="X-UA-Compatible" content="IE=edge">
    <title>${subject}</title>
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; }
        .container { width: 100%; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eee; border-radius: 8px; }
    </style>
</head>
<body>
    <div class="container">
        ${content}
    </div>
</body>
</html>`;
    }

    private generatePlainText(html: string): string {
        if (!html) return '';
        // Simple regex to strip HTML tags and handle line breaks
        let text = html
            .replace(/<style([\s\S]*?)<\/style>/gi, '')
            .replace(/<script([\s\S]*?)<\/script>/gi, '')
            .replace(/<br\s*[\/]?>/gi, '\n')
            .replace(/<p([\s\S]*?)>/gi, '\n')
            .replace(/<\/p>/gi, '\n')
            .replace(/<li([\s\S]*?)>/gi, '\n- ')
            .replace(/<[^>]+>/g, '');

        // Decode basic entities
        text = text
            .replace(/&nbsp;/g, ' ')
            .replace(/&amp;/g, '&')
            .replace(/&lt;/g, '<')
            .replace(/&gt;/g, '>')
            .replace(/&quot;/g, '"');

        return text.trim();
    }

    @Cron(CronExpression.EVERY_MINUTE)
    async processWaitingEmails() {
        const configItems = await this.configService.getModuleConfig('email', '');
        const getVal = (key: string) => configItems?.find(i => i.key === key)?.value;
        
        const isActive = getVal('is_active') !== 'false';
        if (!isActive) return;

        const maxMonth = parseInt(getVal('max_emails_per_month') || '30000');
        const maxDay = parseInt(getVal('max_emails_per_day') || '1000');
        const maxMinute = parseInt(getVal('max_emails_per_minute') || '60');

        const startOfMonth = new Date();
        startOfMonth.setDate(1); startOfMonth.setHours(0, 0, 0, 0);
        
        const startOfDay = new Date(); 
        startOfDay.setHours(0, 0, 0, 0);
        
        const oneMinuteAgo = new Date(Date.now() - 60000);

        const [sentMonth, sentDay, sentMinute] = await Promise.all([
            this.logRepo.count({ where: { status: In(['SENT', 'DELIVERED']), createdAt: MoreThanOrEqual(startOfMonth) } }),
            this.logRepo.count({ where: { status: In(['SENT', 'DELIVERED']), createdAt: MoreThanOrEqual(startOfDay) } }),
            this.logRepo.count({ where: { status: In(['SENT', 'DELIVERED']), createdAt: MoreThanOrEqual(oneMinuteAgo) } }),
        ]);

        if (sentMonth >= maxMonth || sentDay >= maxDay || sentMinute >= maxMinute) {
            return;
        }

        const availableSlots = Math.min(maxMonth - sentMonth, maxDay - sentDay, maxMinute - sentMinute);
        if (availableSlots <= 0) return;

        const waitingEmails = await this.logRepo.find({
            where: { status: 'WAITING' },
            order: { createdAt: 'ASC' },
            take: availableSlots
        });

        for (const log of waitingEmails) {
            await this.logRepo.update(log.id, { status: 'PENDING', errorMessage: '' });
            await this.bgJobsService.enqueue('email_send', {
                logId: log.id,
                to: log.recipient,
                subject: log.subject,
                templateKey: log.metadata?.templateKey,
                context: log.metadata?.context,
                moduleOrigin: log.moduleOrigin,
                attachments: log.metadata?.attachments
            });
        }
    }

    async handleResendWebhook(payload: any, signature: string) {
        // Implementação simplificada: em produção deve usar svix.verify(payload, webhookSecret)
        // Por hora, apenas processamos o evento:
        const { type, data } = payload;
        
        if (!data || !data.email_id) return { received: true };

        const emailLog = await this.logRepo.findOne({ where: { providerEmailId: data.email_id } });
        if (!emailLog) return { received: true }; // Email não foi enviado pelo nosso sistema ou log apagado

        switch (type) {
            case 'email.delivered':
                await this.logRepo.update(emailLog.id, { status: 'DELIVERED', errorMessage: '' });
                this.logger.log(`Email ${emailLog.id} delivered.`);
                break;
            case 'email.bounced':
                await this.logRepo.update(emailLog.id, { status: 'BOUNCED', errorMessage: 'Bounced by provider' });
                this.logger.warn(`Email ${emailLog.id} bounced. Adding to blocklist.`);
                await this.blockEmail({ email: emailLog.recipient, reason: 'Bounced by provider (Resend)' }, 'system', 'Webhook Auto-block');
                break;
            case 'email.complained':
                await this.logRepo.update(emailLog.id, { status: 'COMPLAINED', errorMessage: 'User complained' });
                this.logger.warn(`Email ${emailLog.id} complained. Adding to blocklist.`);
                await this.blockEmail({ email: emailLog.recipient, reason: 'User complained (Resend)' }, 'system', 'Webhook Auto-block');
                break;
        }

        return { received: true };
    }
}
