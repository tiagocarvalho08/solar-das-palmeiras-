import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class SyncUsersSchema1767810100000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // 1. Sync 'users' table
        await this.syncTable(queryRunner, 'users', [
            { name: 'mfa_enabled', type: 'boolean', isNullable: false, default: false },
            { name: 'mfa_secret', type: 'varchar', isNullable: true },
            { name: 'force_password_reset', type: 'boolean', isNullable: false, default: false },
            { name: 'email_verified', type: 'boolean', isNullable: false, default: false },
            { name: 'email_verification_token', type: 'varchar', isNullable: true },
            { name: 'password_updated_at', type: 'timestamp', isNullable: true },
            { name: 'allow_profile_visibility', type: 'boolean', isNullable: false, default: true },
            { name: 'allow_email_notifications', type: 'boolean', isNullable: false, default: true },
            { name: 'allow_marketing_emails', type: 'boolean', isNullable: false, default: false },
            { name: 'job_title', type: 'varchar', isNullable: true },
            { name: 'position_id', type: 'uuid', isNullable: true },
            { name: 'bio', type: 'varchar', isNullable: true, length: '2000' },
            { name: 'headline', type: 'varchar', isNullable: true }
        ]);

        // 2. Sync 'permissions' table
        await this.syncTable(queryRunner, 'permissions', [
            { name: 'is_sensitive', type: 'boolean', isNullable: false, default: false },
            { name: 'responsible_unit_id', type: 'uuid', isNullable: true },
            { name: 'end_date', type: 'timestamp', isNullable: true }
        ]);

        // 3. Sync 'user_permissions' table
        await this.syncTable(queryRunner, 'user_permissions', [
            { name: 'expires_at', type: 'timestamp', isNullable: true },
            { name: 'granted_by_user_id', type: 'uuid', isNullable: true },
            { name: 'granted_at', type: 'timestamp', isNullable: false, default: 'CURRENT_TIMESTAMP' }
        ]);
    }

    private async syncTable(queryRunner: QueryRunner, tableName: string, columns: any[]) {
        const table = await queryRunner.getTable(tableName);
        if (!table) return;

        for (const col of columns) {
            if (!table.findColumnByName(col.name)) {
                await queryRunner.addColumn(tableName, new TableColumn({
                    name: col.name,
                    type: col.type,
                    isNullable: col.isNullable,
                    default: col.default,
                    length: col.length
                }));
            }
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Sync migration, no down needed
    }
}
