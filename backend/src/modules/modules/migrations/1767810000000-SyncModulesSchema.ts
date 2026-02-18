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
        await queryRunner.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'module_apis_type_enum') THEN CREATE TYPE "public"."module_apis_type_enum" AS ENUM('interna', 'externa'); END IF; END $$;`);
        await queryRunner.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'module_apis_environment_enum') THEN CREATE TYPE "public"."module_apis_environment_enum" AS ENUM('dev', 'homolog', 'prod'); END IF; END $$;`);
        await queryRunner.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'module_apis_status_enum') THEN CREATE TYPE "public"."module_apis_status_enum" AS ENUM('ativa', 'desativada'); END IF; END $$;`);

        await this.syncTable(queryRunner, 'module_apis', [
            { name: 'context_path', type: 'varchar', isNullable: true },
            { name: 'swagger_url', type: 'varchar', isNullable: true },
            { name: 'business_domain', type: 'varchar', isNullable: true },
            { name: 'system', type: 'varchar', isNullable: true },
            { name: 'type', type: '"public"."module_apis_type_enum"', isNullable: false, default: "'interna'" },
            { name: 'environment', type: '"public"."module_apis_environment_enum"', isNullable: false, default: "'dev'" },
            { name: 'status', type: '"public"."module_apis_status_enum"', isNullable: false, default: "'ativa'" }
        ]);

        // 3. Sync 'module_api_endpoints'
        await this.syncTable(queryRunner, 'module_api_endpoints', [
            { name: 'request_payload_schema', type: 'text', isNullable: true },
            { name: 'request_example', type: 'text', isNullable: true }
        ]);

        // 4. Sync 'module_api_parameters'
        await queryRunner.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'module_api_parameters_source_enum') THEN CREATE TYPE "public"."module_api_parameters_source_enum" AS ENUM('query', 'path'); END IF; END $$;`);
        await this.syncTable(queryRunner, 'module_api_parameters', [
            { name: 'source', type: '"public"."module_api_parameters_source_enum"', isNullable: false, default: "'query'" }
        ]);

        // 5. Sync 'module_api_headers'
        await queryRunner.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'module_api_headers_source_enum') THEN CREATE TYPE "public"."module_api_headers_source_enum" AS ENUM('request', 'response'); END IF; END $$;`);
        await this.syncTable(queryRunner, 'module_api_headers', [
            { name: 'source', type: '"public"."module_api_headers_source_enum"', isNullable: false, default: "'request'" }
        ]);

        // 6. Sync 'module_api_responses'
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
