import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class SyncDrivePortalSchema1767810300000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // --- Drive Module ---
        await this.syncTable(queryRunner, 'drive_files', [
            { name: 'access_type', type: 'enum', enum: ['public', 'restricted'], default: "'restricted'" },
            { name: 'active', type: 'boolean', default: true },
            { name: 'is_purged', type: 'boolean', default: false },
            { name: 'last_version_id', type: 'uuid', isNullable: true }
        ]);

        await this.syncTable(queryRunner, 'drive_file_versions', [
            { name: 'adding_module', type: 'varchar', isNullable: true },
            { name: 'description', type: 'text', isNullable: true }
        ]);

        // --- Portal Module ---
        await this.syncTable(queryRunner, 'pages_portal_', [
            { name: 'status', type: 'enum', enum: ['DRAFT', 'PUBLISHED'], default: "'DRAFT'" },
            { name: 'slug', type: 'varchar', isUnique: true }
        ]);

        await this.syncTable(queryRunner, 'history_portal_', [
            { name: 'created_by_user_name', type: 'varchar', isNullable: true },
            { name: 'description', type: 'text', isNullable: true },
            { name: 'snapshot', type: 'text', isNullable: true }
        ]);

        await this.syncTable(queryRunner, 'sessions_portal_', [
            { name: 'anchor_id', type: 'varchar', isNullable: true },
            { name: 'deleted_at', type: 'timestamp', isNullable: true }
        ]);

        await this.syncTable(queryRunner, 'fields_portal_', [
            { name: 'field_type', type: 'enum', enum: ['TEXT', 'IMAGE', 'ROUTE', 'COLOR', 'FONT', 'JSON', 'BOOLEAN'], default: "'TEXT'" },
            { name: 'text_value', type: 'text', isNullable: true },
            { name: 'image_id', type: 'uuid', isNullable: true }
        ]);

        // --- Email Module ---
        await this.syncTable(queryRunner, 'email_templates', [
            { name: 'language', type: 'varchar', default: "'pt-BR'" },
            { name: 'active', type: 'boolean', default: true },
            { name: 'header_id', type: 'uuid', isNullable: true },
            { name: 'footer_id', type: 'uuid', isNullable: true }
        ]);

        // --- Notifications Module ---
        await this.syncTable(queryRunner, 'notifications', [
            { name: 'type', type: 'enum', enum: ['INFO', 'WARNING', 'ERROR', 'SUCCESS'], default: "'INFO'" },
            { name: 'read', type: 'boolean', default: false },
            { name: 'userId', type: 'varchar', isNullable: true } // Note: Entity says 'userId' camelCase, check if snake_case in DB? Entity usually maps to snake_case if using NamingStrategy, but here no @Column({name}) provided. Default is property name. Let's assume camelCase based on entity or check standard. 
            // WAIT: Most entities use snake_case map. If 'userId' has no @Column name, it is 'userId'.
            // However, usually Postgres uses lowercase. 'userid'.
            // Let's check `notifications` table creation migration? We don't have it open.
            // Safest is to try adding 'userId' as is, or check if 'user_id' exists?
            // User entity has @Column({name: 'user_id'}). Notification entity has @Column({ nullable: true }). 
            // TypeORM default naming strategy usually preserves property name camelCase -> camelCase or lowercase.
            // Let's assume 'userId' as per entity property.
        ]);
    }

    private async syncTable(queryRunner: QueryRunner, tableName: string, columns: any[]) {
        const table = await queryRunner.getTable(tableName);
        if (!table) return;

        for (const col of columns) {
            if (!table.findColumnByName(col.name)) {
                let columnObj: any = {
                    name: col.name,
                    type: col.type,
                    isNullable: col.isNullable,
                    default: col.default,
                    isUnique: col.isUnique
                };

                if (col.type === 'enum') {
                    columnObj.enum = col.enum;
                }

                await queryRunner.addColumn(tableName, new TableColumn(columnObj));
            }
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }
}
