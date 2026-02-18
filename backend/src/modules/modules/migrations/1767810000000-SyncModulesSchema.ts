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

        // 7. Sync 'module_api_permissions'
        await this.syncTable(queryRunner, 'module_api_permissions', [
            { name: 'apiId', type: 'uuid', isNullable: false },
            { name: 'method', type: 'varchar', isNullable: false },
            { name: 'permissionKey', type: 'varchar', isNullable: false }
        ]);

        // 8. Sync Foreign Keys
        await this.syncFK(queryRunner, 'module_api_permissions', 'FK_module_api_permissions_api', 'apiId', 'module_apis', 'id', 'CASCADE');
    }

    private async syncFK(queryRunner: QueryRunner, table: string, name: string, column: string, refTable: string, refColumn: string, onDelete: string = 'NO ACTION') {
        const hasFK = await queryRunner.query(`
            SELECT 1 FROM information_schema.table_constraints 
            WHERE constraint_name = '${name}' AND table_name = '${table}'
        `);
        if (hasFK.length === 0) {
            await queryRunner.query(`ALTER TABLE "${table}" ADD COLUMN IF NOT EXISTS "${column}" uuid`); // Ensure column exists for base tables
            await queryRunner.query(`ALTER TABLE "${table}" ADD CONSTRAINT "${name}" FOREIGN KEY ("${column}") REFERENCES "${refTable}"("${refColumn}") ON DELETE ${onDelete}`);
        }
    }

    private async syncTable(queryRunner: QueryRunner, tableName: string, columns: any[]) {
        // Ensure table exists (except for core tables like 'modules')
        if (tableName !== 'modules') {
            await queryRunner.query(`CREATE TABLE IF NOT EXISTS "${tableName}" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_${tableName}" PRIMARY KEY ("id"))`);
        }

        const table = await queryRunner.getTable(tableName);
        if (!table) return;

        for (const col of columns) {
            if (!table.findColumnByName(col.name)) {
                await queryRunner.addColumn(tableName, new TableColumn({
                    name: col.name,
                    type: col.type,
                    isNullable: col.isNullable !== undefined ? col.isNullable : true,
                    default: col.default,
                    length: col.length,
                    isUnique: col.isUnique
                }));
            }
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // No down needed for safety sync
    }
}
