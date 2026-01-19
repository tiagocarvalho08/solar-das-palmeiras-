import { Injectable, OnModuleInit, Logger, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { ConfigurationService } from '../configuration/configuration.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { EmailTemplate } from './email-template.entity';
import { EmailHeader } from './email-header.entity';
import { EmailFooter } from './email-footer.entity';
import { EmailLog } from './email-log.entity';
import { EmailBlocklist } from './email-blocklist.entity';
import { CreateEmailTemplateDto } from './dto/create-email-template.dto';
import { UpdateEmailTemplateDto } from './dto/update-email-template.dto';
import { CreateEmailHeaderDto, UpdateEmailHeaderDto, CreateEmailFooterDto, UpdateEmailFooterDto, CreateBlocklistDto } from './dto/email-extras.dto';
import { PaginationDto } from '../../common/dto/pagination.dto';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService implements OnModuleInit {
    private readonly logger = new Logger(EmailService.name);

    constructor(
        private readonly configService: ConfigurationService,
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
    ) { }

    onModuleInit() {
        this.configService.registerModule({
            key: 'email',
            labelI18nKey: 'email:config.title',
            icon: 'Mail',
            category: 'system',
            items: [
                { key: 'provider', type: 'select', labelI18nKey: 'email:config.provider', options: ['SMTP', 'SENDGRID'], defaultValue: 'SMTP', scope: 'GLOBAL' },
                { key: 'sender_name', type: 'text', labelI18nKey: 'email:config.sender_name', scope: 'GLOBAL' },
                { key: 'sender_email', type: 'email', labelI18nKey: 'email:config.sender_email', scope: 'GLOBAL' },

                // SMTP Settings
                { key: 'smtp_host', type: 'text', labelI18nKey: 'email:config.smtp_host', scope: 'GLOBAL', condition: { key: 'provider', operator: 'eq', value: 'SMTP' } },
                { key: 'smtp_port', type: 'number', labelI18nKey: 'email:config.smtp_port', defaultValue: '587', scope: 'GLOBAL', condition: { key: 'provider', operator: 'eq', value: 'SMTP' } },
                { key: 'smtp_user', type: 'text', labelI18nKey: 'email:config.smtp_user', scope: 'GLOBAL', condition: { key: 'provider', operator: 'eq', value: 'SMTP' } },
                { key: 'smtp_pass', type: 'password', labelI18nKey: 'email:config.smtp_pass', scope: 'GLOBAL', condition: { key: 'provider', operator: 'eq', value: 'SMTP' } },
                { key: 'smtp_secure', type: 'boolean', labelI18nKey: 'email:config.smtp_secure', descriptionI18nKey: 'email:config.smtp_secure_help', defaultValue: 'true', scope: 'GLOBAL', condition: { key: 'provider', operator: 'eq', value: 'SMTP' } },

                // Sendgrid Settings
                { key: 'sendgrid_apikey', type: 'password', labelI18nKey: 'email:config.sendgrid_apikey', scope: 'GLOBAL', condition: { key: 'provider', operator: 'eq', value: 'SENDGRID' } },
            ]
        });
        this.logger.log('Email configuration registered.');
    }

    // --- Templates CRUD ---

    async createTemplate(dto: CreateEmailTemplateDto): Promise<EmailTemplate> {
        // Validate duplicates
        const existing = await this.templateRepo.findOneBy({ name: dto.name });
        if (existing) throw new BadRequestException('Template name already exists');
        const template = this.templateRepo.create(dto);
        return this.templateRepo.save(template);
    }

    async findAllTemplates(): Promise<EmailTemplate[]> {
        return this.templateRepo.find({ order: { name: 'ASC' } });
    }

    async findTemplateByKey(name: string): Promise<EmailTemplate | null> {
        return this.templateRepo.findOneBy({ name, active: true });
    }

    async updateTemplate(id: string, dto: UpdateEmailTemplateDto): Promise<EmailTemplate> {
        await this.templateRepo.update(id, dto);
        return this.templateRepo.findOneBy({ id: id }) as Promise<EmailTemplate>;
    }

    async removeTemplate(id: string): Promise<void> {
        // Check usage? Ideally yes.
        await this.templateRepo.delete(id);
    }

    // --- Headers & Footers CRUD ---

    async findAllHeaders(): Promise<EmailHeader[]> {
        return this.headerRepo.find({ order: { name: 'ASC' } });
    }

    async createHeader(dto: CreateEmailHeaderDto): Promise<EmailHeader> {
        return this.headerRepo.save(this.headerRepo.create(dto));
    }

    async updateHeader(id: string, dto: UpdateEmailHeaderDto): Promise<EmailHeader> {
        await this.headerRepo.update(id, dto);
        return this.headerRepo.findOneBy({ id }) as Promise<EmailHeader>;
    }

    async removeHeader(id: string): Promise<void> {
        await this.headerRepo.delete(id);
    }

    async findAllFooters(): Promise<EmailFooter[]> {
        return this.footerRepo.find({ order: { name: 'ASC' } });
    }

    async createFooter(dto: CreateEmailFooterDto): Promise<EmailFooter> {
        return this.footerRepo.save(this.footerRepo.create(dto));
    }

    async updateFooter(id: string, dto: UpdateEmailFooterDto): Promise<EmailFooter> {
        await this.footerRepo.update(id, dto);
        return this.footerRepo.findOneBy({ id }) as Promise<EmailFooter>;
    }

    async removeFooter(id: string): Promise<void> {
        await this.footerRepo.delete(id);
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

    async blockEmail(dto: CreateBlocklistDto): Promise<EmailBlocklist> {
        const existing = await this.blocklistRepo.findOneBy({ email: dto.email });
        if (existing) throw new BadRequestException('Email already blocked');
        return this.blocklistRepo.save(this.blocklistRepo.create(dto));
    }

    async unblockEmail(id: string): Promise<void> {
        await this.blocklistRepo.delete(id);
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

    async sendEmail(to: string, subject: string, templateKey: string, context: any, moduleOrigin?: string) {
        this.logger.log(`Attempting to send email to ${to} using template ${templateKey}`);

        // 1. Check Blocklist
        const blocked = await this.blocklistRepo.findOneBy({ email: to });
        if (blocked) {
            this.logger.warn(`Email ${to} is blocked. Reason: ${blocked.reason}`);
            await this.logEmail(to, subject, 'BLOCKED', 'N/A', `Blocked: ${blocked.reason}`, moduleOrigin);
            throw new BadRequestException(`Email address ${to} is blocked.`);
        }

        // 2. Load Configuration
        const configItems = await this.configService.getModuleConfig('email', '');
        const getVal = (key: string) => configItems?.find(i => i.key === key)?.value;

        const provider = getVal('provider') || 'SMTP';
        const senderName = getVal('sender_name') || 'No Reply';
        const senderEmail = getVal('sender_email') || 'noreply@example.com';

        // 3. Load and Render Template
        let finalBody = '';
        let finalSubject = subject;

        if (templateKey) {
            const template = await this.findTemplateByKey(templateKey);
            if (template) {
                finalSubject = template.subject || subject;
                finalSubject = this.replaceVariables(finalSubject, context);
                finalBody = this.replaceVariables(template.body, context);
            } else {
                this.logger.warn(`Template ${templateKey} not found. Sending without body or failing.`);
                finalBody = `Template ${templateKey} not found. Context: ${JSON.stringify(context)}`;
            }
        } else {
            finalBody = context?.body || '';
        }

        // 4. Send via Provider
        try {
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
                    secure,
                    auth: { user, pass },
                });

                await transporter.sendMail({
                    from: `"${senderName}" <${senderEmail}>`,
                    to,
                    subject: finalSubject,
                    html: finalBody,
                });

            } else if (provider === 'SENDGRID') {
                // Simplified SendGrid via SMTP or API placeholder
                throw new Error('SendGrid API implementation pending. Please use SMTP with SendGrid credentials.');
            }

            await this.logEmail(to, finalSubject, 'SENT', provider, null, moduleOrigin);
            this.logger.log(`Email sent to ${to}`);

        } catch (error: any) {
            this.logger.error(`Failed to send email: ${error.message}`);
            await this.logEmail(to, finalSubject, 'ERROR', provider, error.message, moduleOrigin);
            throw new InternalServerErrorException(`Failed to send email: ${error.message}`);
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
}
