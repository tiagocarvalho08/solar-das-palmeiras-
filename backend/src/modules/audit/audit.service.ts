
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditEntry, AuditEntryType } from './audit-entry.entity';
import { AuditSubscriber } from './audit.subscriber';
import { PaginationDto, Order } from '../../common/dto/pagination.dto';
import { PaginatedResult } from '../../common/interfaces/paginated-result.interface';
import { TypeORMQueryBuilder } from '../../common/utils/typeorm-query-builder';

export interface AuditEventData {
    operation: string;
    user?: {
        id: string;
        name?: string;
        email?: string;
    };
    moduleName?: string;
    correlationId?: string;
    detail?: any; // JSON object
}

@Injectable()
export class AuditService {
    constructor(
        @InjectRepository(AuditEntry)
        private auditEntryRepository: Repository<AuditEntry>,
        private readonly subscriber: AuditSubscriber, // Force instantiation
    ) { }

    /**
     * Register a custom event (e.g., Login, External API call).
     */
    async registerEvent(data: AuditEventData): Promise<AuditEntry> {
        const entry = new AuditEntry();
        entry.entry_type = AuditEntryType.EVENT;
        entry.operation = data.operation;
        entry.user_id = data.user?.id || null;
        entry.user_name = data.user?.name || null;
        entry.user_email = data.user?.email || null;
        entry.module_name = data.moduleName || null;
        entry.correlation_id = data.correlationId || null;
        entry.detail = data.detail || null;
        // table_name and record_id are null for events usually, but can be set if needed
        entry.table_name = null;
        entry.record_id = null;

        return this.auditEntryRepository.save(entry);
    }

    /**
     * Internal helper to save an audit entry.
     */
    async createEntry(entry: AuditEntry): Promise<AuditEntry> {
        return this.auditEntryRepository.save(entry);
    }

    async findAll(paginationDto: PaginationDto): Promise<PaginatedResult<AuditEntry>> {
        const { page = 1, limit = 20, q, filters, sort, order = Order.DESC } = paginationDto;

        const qb = this.auditEntryRepository.createQueryBuilder('audit');

        const allowedFields = ['operation', 'table_name', 'module_name', 'user_name', 'timestamp_utc', 'entry_type', 'user_id'];
        TypeORMQueryBuilder.applyFilters(qb, filters, allowedFields);

        // Map q to generic search if needed (operation or user_name or detail?)
        // Audit is specific, maybe q isn't best. But let's map q to operation or user_name.
        if (q) {
            qb.andWhere('(audit.operation ILIKE :q OR audit.user_name ILIKE :q OR audit.table_name ILIKE :q)', { q: `%${q}%` });
        }

        // Previous controller logic had filters: operation, table_name, user_id, entry_type.
        // These can be passed via generic 'filters' now, e.g. filters[operation]=X.
        // We can ALSO keep specific mapping if we want to ensure backward compatibility or ease.
        // The applyFilters handles exact matches. for 'like', use filters[field][like]=val.

        // Ensure default sort
        if (sort) {
            qb.orderBy(`audit.${sort}`, order);
        } else {
            qb.orderBy('audit.timestamp_utc', 'DESC');
        }

        qb.skip((page - 1) * limit).take(limit);

        const [data, total] = await qb.getManyAndCount();

        return {
            data,
            meta: {
                total,
                page: Number(page),
                limit: Number(limit),
                lastPage: Math.ceil(total / limit),
            },
        };
    }

    /**
     * Manually log a Data Change (for modules using raw queries like DbEditor).
     */
    async logDataChange(
        tableName: string,
        recordId: string,
        operation: 'INSERT' | 'UPDATE' | 'DELETE',
        oldData: any,
        newData: any,
        user?: { id: string; name?: string; email?: string }
    ) {
        const entry = new AuditEntry();
        entry.entry_type = AuditEntryType.DATA_CHANGE;
        entry.operation = operation;
        entry.table_name = tableName;
        entry.record_id = recordId;
        entry.timestamp_utc = new Date();

        // User info
        entry.user_id = user?.id || 'system';
        entry.user_name = user?.name || null;
        entry.user_email = user?.email || null;

        const savedEntry = await this.auditEntryRepository.save(entry);

        // Calculate fields
        const fields: any[] = []; // Explicit type

        if (operation === 'INSERT' && newData) {
            for (const [key, value] of Object.entries(newData)) {
                fields.push(this.createField(savedEntry.id, key, null, value));
            }
        } else if (operation === 'DELETE' && oldData) {
            for (const [key, value] of Object.entries(oldData)) {
                fields.push(this.createField(savedEntry.id, key, value, null));
            }
        } else if (operation === 'UPDATE' && oldData && newData) {
            for (const key of Object.keys(newData)) {
                const oldValue = oldData[key];
                const newValue = newData[key];
                if (oldValue !== newValue) {
                    fields.push(this.createField(savedEntry.id, key, oldValue, newValue));
                }
            }
        }

        if (fields.length > 0) {
            // We need repository for fields. Since we injected AuditEntry repo only, we can use manager or inject field repo.
            // For simplicity, let's assuming we inject AuditEntryField repo or use the manager from AuditEntry repo.
            await this.auditEntryRepository.manager.getRepository('audit_entry_field').save(fields);
        }

        return savedEntry;
    }

    private createField(entryId: string, key: string, oldVal: any, newVal: any) {
        // We return a matching object structure compatible with the entity
        return {
            audit_entry_id: entryId,
            field_name: key,
            old_value: oldVal,
            new_value: newVal,
        };
    }
}
