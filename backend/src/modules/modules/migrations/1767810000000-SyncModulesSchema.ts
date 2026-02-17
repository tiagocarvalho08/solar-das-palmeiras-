import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class SyncModulesSchema1767810000000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // 1. Sync 'modules' table
        await this.syncTable(queryRunner, 'modules', [
            { name: 'key', type: 'varchar', isUnique: true },
            { name: 'menuItems', type: 'jsonb', isNullable: true },
            { name: 'dependencies', type: 'jsonb', isNullable: true },
            { name: 'readme', type: 'text', isNullable: true }
        ]);

        // 2. Sync 'module_apis' table
        await this.syncTable(queryRunner, 'module_apis', [
            { name: 'context_path', type: 'varchar', isNullable: true },
            { name: 'swagger_url', type: 'varchar', isNullable: true },
            { name: 'business_domain', type: 'varchar', isNullable: true },
            { name: 'system', type: 'varchar', isNullable: true }
        ]);

        // 3. Sync 'module_api_endpoints'
        await this.syncTable(queryRunner, 'module_api_endpoints', [
            { name: 'request_payload_schema', type: 'text', isNullable: true },
            { name: 'request_example', type: 'text', isNullable: true }
        ]);

        // 4. Sync 'module_api_responses'
        await this.syncTable(queryRunner, 'module_api_responses', [
            { name: 'body_example', type: 'text', isNullable: true }
        ]);
    }

    private async syncTable(queryRunner: QueryRunner, tableName: string, columns: any[]) {
        const table = await queryRunner.getTable(tableName);
        if (!table) return; // Se a tabela não existe, a migration de criação deve rodar antes (ou assumimos que tables base existem)

        for (const col of columns) {
            if (!table.findColumnByName(col.name)) {
                await queryRunner.addColumn(tableName, new TableColumn({
                    name: col.name,
                    type: col.type,
                    isNullable: col.isNullable,
                    isUnique: col.isUnique
                }));
            }
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // No down needed for safety sync
    }
}
