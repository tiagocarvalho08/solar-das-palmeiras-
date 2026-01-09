import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class DbEditorService {
    private readonly logger = new Logger(DbEditorService.name);

    constructor(
        private readonly dataSource: DataSource,
        private readonly auditService: AuditService
    ) { }

    // ... (getTables and getTableRecords remain unchanged, skipping for brevity in replacement if possible, but tool requires contiguous block. I will target constructor and updateRecord separately or just updateRecord if I can insert constructor param)

    // Actually, I need to update constructor first.
    // Let's do partial updates. First constructor.


    async getTables() {
        // Query to get table names, row count (estimate), and size
        const query = `
            SELECT
                t.table_name as "tableName",
                (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = t.table_name) as "columnCount",
                pg_size_pretty(pg_total_relation_size('"' || t.table_schema || '"."' || t.table_name || '"')) as "size",
                (SELECT n_live_tup FROM pg_stat_user_tables WHERE relname = t.table_name) as "rowCount"
            FROM information_schema.tables t
            WHERE t.table_schema = 'public'
            ORDER BY t.table_name;
        `;

        try {
            const result = await this.dataSource.query(query);
            return result.map(row => ({
                ...row,
                // Simulate last access for now as Postgres doesn't track this by default efficiently without extensions
                lastAccess: new Date().toISOString()
            }));
        } catch (error) {
            this.logger.error('Error fetching tables', error);
            throw new BadRequestException('Failed to fetch table list');
        }
    }

    async getTableRecords(tableName: string, page: number = 1, limit: number = 30) {
        // Sanitize tableName to prevent SQL Injection (basic alphanumeric check)
        if (!/^[a-zA-Z0-9_]+$/.test(tableName)) {
            throw new BadRequestException('Invalid table name');
        }

        const offset = (page - 1) * limit;

        try {
            // Get Primary Key
            const pkQuery = `
                SELECT a.attname
                FROM   pg_index i
                JOIN   pg_attribute a ON a.attrelid = i.indrelid
                                     AND a.attnum = ANY(i.indkey)
                WHERE  i.indrelid = '${tableName}'::regclass
                AND    i.indisprimary;
            `;
            const pkResult = await this.dataSource.query(pkQuery);
            const pk = pkResult.length > 0 ? pkResult[0].attname : 'id'; // Default to 'id'

            // Get Rows
            const dataQuery = `SELECT * FROM "${tableName}" ORDER BY "${pk}" DESC LIMIT ${limit} OFFSET ${offset}`;
            const rows = await this.dataSource.query(dataQuery);

            // Get Total Count
            const countQuery = `SELECT COUNT(*) as total FROM "${tableName}"`;
            const countResult = await this.dataSource.query(countQuery);
            const total = parseInt(countResult[0].total, 10);

            // Get Column Metadata (types)
            const metaQuery = `
                SELECT column_name, data_type 
                FROM information_schema.columns 
                WHERE table_name = '${tableName}';
            `;
            const columns = await this.dataSource.query(metaQuery);

            return {
                data: rows,
                meta: {
                    total,
                    page,
                    limit,
                    lastPage: Math.ceil(total / limit),
                },
                columns
            };
        } catch (error) {
            this.logger.error(`Error fetching records for ${tableName}`, error);
            throw new BadRequestException(`Failed to fetch records for table ${tableName}`);
        }
    }

    async updateRecord(tableName: string, id: string, updateData: any) {
        if (!/^[a-zA-Z0-9_]+$/.test(tableName)) {
            throw new BadRequestException('Invalid table name');
        }

        try {
            // Determine Primary Key again
            const pkQuery = `
                SELECT a.attname
                FROM   pg_index i
                JOIN   pg_attribute a ON a.attrelid = i.indrelid
                                     AND a.attnum = ANY(i.indkey)
                WHERE  i.indrelid = '${tableName}'::regclass
                AND    i.indisprimary;
            `;
            const pkResult = await this.dataSource.query(pkQuery);
            const pk = pkResult.length > 0 ? pkResult[0].attname : 'id';

            // Fetch Old Record for Audit
            const oldRecordQuery = `SELECT * FROM "${tableName}" WHERE "${pk}" = $1`;
            const oldRecordResult = await this.dataSource.query(oldRecordQuery, [id]);
            const oldRecord = oldRecordResult.length > 0 ? oldRecordResult[0] : null;

            // Construct Update Query
            const sets: string[] = [];
            const values: any[] = [];
            let paramIndex = 1;

            for (const [key, value] of Object.entries(updateData)) {
                if (key !== pk) { // Don't update PK
                    sets.push(`"${key}" = $${paramIndex}`);
                    values.push(value);
                    paramIndex++;
                }
            }

            if (sets.length === 0) return { message: 'No changes to update' };

            values.push(id);
            const query = `UPDATE "${tableName}" SET ${sets.join(', ')} WHERE "${pk}" = $${paramIndex} RETURNING *`;

            const result = await this.dataSource.query(query, values);

            if (result.length === 0) {
                throw new BadRequestException('Record not found or not updated');
            }

            const newRecord = result[0];

            // Log Audit
            if (oldRecord) {
                await this.auditService.logDataChange(
                    tableName,
                    id,
                    'UPDATE',
                    oldRecord,
                    newRecord,
                    { id: 'system' } // TODO: Pass user from controller
                );
            }

            return newRecord;

        } catch (error) {
            this.logger.error(`Error updating record ${id} in ${tableName}`, error);
            throw new BadRequestException(`Failed to update record in ${tableName}`);
        }
    }
}
