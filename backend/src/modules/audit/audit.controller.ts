
import { Controller, Get, Param, Query } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditEntry } from './audit-entry.entity';
import { AuditEntryField } from './audit-entry-field.entity';

@Controller('audit')
export class AuditController {
    constructor(
        @InjectRepository(AuditEntry)
        private auditEntryRepository: Repository<AuditEntry>,
        @InjectRepository(AuditEntryField)
        private auditEntryFieldRepository: Repository<AuditEntryField>,
    ) { }

    @Get()
    async findAll(@Query() query: any) {
        const qb = this.auditEntryRepository.createQueryBuilder('audit');

        if (query.operation) {
            qb.andWhere('audit.operation = :operation', { operation: query.operation });
        }
        if (query.table_name) {
            qb.andWhere('audit.table_name = :table', { table: query.table_name });
        }
        if (query.user_id) {
            qb.andWhere('audit.user_id = :user', { user: query.user_id });
        }
        if (query.entry_type) {
            qb.andWhere('audit.entry_type = :type', { type: query.entry_type });
        }

        qb.orderBy('audit.timestamp_utc', 'DESC');

        // Simple pagination
        const page = query.page ? parseInt(query.page) : 1;
        const limit = query.limit ? parseInt(query.limit) : 20;
        qb.skip((page - 1) * limit).take(limit);

        const [items, total] = await qb.getManyAndCount();

        return {
            data: items,
            meta: {
                total,
                page,
                limit,
                pages: Math.ceil(total / limit),
            },
        };
    }

    @Get(':id')
    async findOne(@Param('id') id: string) {
        const entry = await this.auditEntryRepository.findOne({ where: { id } });
        if (!entry) return null;

        if (entry.entry_type === 'DATA_CHANGE') {
            const fields = await this.auditEntryFieldRepository.find({
                where: { audit_entry_id: id },
            });
            return { ...entry, fields };
        }

        return entry;
    }
}
