import { MigrationInterface, QueryRunner } from "typeorm";

export class ModulesBaseline1770000000001 implements MigrationInterface {
    name = 'ModulesBaseline1770000000001'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // 1. Rename existing tables if they exist
        const tablesToRename = [
            { old: 'modules', new: 'modules_base_modules' },
            { old: 'module_apis', new: 'modules_module_apis' },
            { old: 'module_api_endpoints', new: 'modules_module_api_endpoints' },
            { old: 'module_api_parameters', new: 'modules_module_api_parameters' },
            { old: 'module_api_headers', new: 'modules_module_api_headers' },
            { old: 'module_api_responses', new: 'modules_module_api_responses' },
            { old: 'module_api_permissions', new: 'modules_module_api_permissions' },
            { old: 'module_releases', new: 'modules_module_releases' }
        ];

        for (const table of tablesToRename) {
            const check = await queryRunner.query(`SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = '${table.old}')`);
            if (check[0].exists) {
                // Check if new table already exists to avoid conflict
                const checkNew = await queryRunner.query(`SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = '${table.new}')`);
                if (!checkNew[0].exists) {
                    await queryRunner.query(`ALTER TABLE "${table.old}" RENAME TO "${table.new}"`);
                }
            }
        }

        // 2. Ensure modules_base_modules has correct columns and types
        const baseTableCheck = await queryRunner.query(`SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'modules_base_modules')`);
        if (!baseTableCheck[0].exists) {
            await queryRunner.query(`CREATE TABLE IF NOT EXISTS "modules_base_modules" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "key" character varying NOT NULL,
                "name" character varying NOT NULL,
                "description" text,
                "readme" text,
                "version" character varying NOT NULL DEFAULT '1.0.0',
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "UQ_modules_key" UNIQUE ("key"),
                CONSTRAINT "PK_modules_id" PRIMARY KEY ("id")
            )`);
        } else {
            // Ensure timestamps exist
            await queryRunner.query(`ALTER TABLE "modules_base_modules" ADD COLUMN IF NOT EXISTS "created_at" TIMESTAMP NOT NULL DEFAULT now()`);
            await queryRunner.query(`ALTER TABLE "modules_base_modules" ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMP NOT NULL DEFAULT now()`);
            await queryRunner.query(`ALTER TABLE "modules_base_modules" ADD COLUMN IF NOT EXISTS "readme" text`);
        }

        // 3. Create new relational tables
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "modules_menu_items" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "module_id" uuid NOT NULL,
            "key" character varying NOT NULL,
            "title" character varying NOT NULL,
            "icon" character varying,
            "route" character varying,
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "PK_modules_menu_items_id" PRIMARY KEY ("id"),
            CONSTRAINT "FK_modules_menu_items_module" FOREIGN KEY ("module_id") REFERENCES "modules_base_modules"("id") ON DELETE CASCADE
        )`);

        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "modules_menu_item_permissions" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "menu_item_id" uuid NOT NULL,
            "method" character varying NOT NULL,
            "permission_key" character varying NOT NULL,
            "description" text,
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "PK_modules_menu_item_permissions_id" PRIMARY KEY ("id"),
            CONSTRAINT "FK_modules_menu_item_permissions_item" FOREIGN KEY ("menu_item_id") REFERENCES "modules_menu_items"("id") ON DELETE CASCADE
        )`);

        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "modules_dependencies" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "module_id" uuid NOT NULL,
            "dependency_module_id" character varying NOT NULL,
            "dependency_name" character varying,
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "PK_modules_dependencies_id" PRIMARY KEY ("id"),
            CONSTRAINT "FK_modules_dependencies_module" FOREIGN KEY ("module_id") REFERENCES "modules_base_modules"("id") ON DELETE CASCADE
        )`);

        // 4. Update other tables columns to snake_case and ensure timestamps
        const alterQueries = [
            // module_apis
            `ALTER TABLE "modules_module_apis" RENAME COLUMN "moduleId" TO "module_id"`,
            `ALTER TABLE "modules_module_apis" RENAME COLUMN "businessDomain" TO "business_domain"`,
            `ALTER TABLE "modules_module_apis" RENAME COLUMN "baseUrl" TO "base_url"`,
            `ALTER TABLE "modules_module_apis" RENAME COLUMN "swaggerUrl" TO "swagger_url"`,
            `ALTER TABLE "modules_module_apis" RENAME COLUMN "contextPath" TO "context_path"`,
            `ALTER TABLE "modules_module_apis" ADD COLUMN IF NOT EXISTS "created_at" TIMESTAMP NOT NULL DEFAULT now()`,
            `ALTER TABLE "modules_module_apis" ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMP NOT NULL DEFAULT now()`,

            // module_api_endpoints
            `ALTER TABLE "modules_module_api_endpoints" RENAME COLUMN "apiId" TO "api_id"`,
            `ALTER TABLE "modules_module_api_endpoints" RENAME COLUMN "requestPayloadSchema" TO "request_payload_schema"`,
            `ALTER TABLE "modules_module_api_endpoints" RENAME COLUMN "requestExample" TO "request_example"`,
            `ALTER TABLE "modules_module_api_endpoints" ADD COLUMN IF NOT EXISTS "created_at" TIMESTAMP NOT NULL DEFAULT now()`,
            `ALTER TABLE "modules_module_api_endpoints" ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMP NOT NULL DEFAULT now()`,

            // module_api_parameters
            `ALTER TABLE "modules_module_api_parameters" RENAME COLUMN "endpointId" TO "endpoint_id"`,
            `ALTER TABLE "modules_module_api_parameters" ADD COLUMN IF NOT EXISTS "created_at" TIMESTAMP NOT NULL DEFAULT now()`,
            `ALTER TABLE "modules_module_api_parameters" ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMP NOT NULL DEFAULT now()`,

            // module_api_headers
            `ALTER TABLE "modules_module_api_headers" RENAME COLUMN "endpointId" TO "endpoint_id"`,
            `ALTER TABLE "modules_module_api_headers" ADD COLUMN IF NOT EXISTS "created_at" TIMESTAMP NOT NULL DEFAULT now()`,
            `ALTER TABLE "modules_module_api_headers" ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMP NOT NULL DEFAULT now()`,

            // module_api_responses
            `ALTER TABLE "modules_module_api_responses" RENAME COLUMN "endpointId" TO "endpoint_id"`,
            `ALTER TABLE "modules_module_api_responses" RENAME COLUMN "statusCode" TO "status_code"`,
            `ALTER TABLE "modules_module_api_responses" RENAME COLUMN "bodyExample" TO "body_example"`,
            `ALTER TABLE "modules_module_api_responses" ADD COLUMN IF NOT EXISTS "created_at" TIMESTAMP NOT NULL DEFAULT now()`,
            `ALTER TABLE "modules_module_api_responses" ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMP NOT NULL DEFAULT now()`,

            // module_api_permissions
            `ALTER TABLE "modules_module_api_permissions" RENAME COLUMN "apiId" TO "api_id"`,
            `ALTER TABLE "modules_module_api_permissions" RENAME COLUMN "permissionKey" TO "permission_key"`,
            `ALTER TABLE "modules_module_api_permissions" ADD COLUMN IF NOT EXISTS "created_at" TIMESTAMP NOT NULL DEFAULT now()`,
            `ALTER TABLE "modules_module_api_permissions" ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMP NOT NULL DEFAULT now()`,

            // module_releases
            `ALTER TABLE "modules_module_releases" RENAME COLUMN "moduleId" TO "module_id"`,
            `ALTER TABLE "modules_module_releases" ADD COLUMN IF NOT EXISTS "created_at" TIMESTAMP NOT NULL DEFAULT now()`,
            `ALTER TABLE "modules_module_releases" ADD COLUMN IF NOT EXISTS "updated_at" TIMESTAMP NOT NULL DEFAULT now()`
        ];

        for (const query of alterQueries) {
            try {
                // Extract table and column names to check for existence before renaming
                const match = query.match(/ALTER TABLE "(.+)" RENAME COLUMN "(.+)" TO "(.+)"/);
                if (match) {
                    const [_, tableName, oldCol, newCol] = match;
                    const colCheck = await queryRunner.query(`SELECT EXISTS (SELECT FROM information_schema.columns WHERE table_name = '${tableName}' AND column_name = '${oldCol}')`);
                    const newColCheck = await queryRunner.query(`SELECT EXISTS (SELECT FROM information_schema.columns WHERE table_name = '${tableName}' AND column_name = '${newCol}')`);

                    if (colCheck[0].exists && !newColCheck[0].exists) {
                        await queryRunner.query(query);
                    }
                } else {
                    await queryRunner.query(query);
                }
            } catch (err) {
                // Ignore errors if column doesn't exist
            }
        }

        // 5. Data Migration (Optional/Best effort - Modules will re-sync anyway)
        // We drop jsonb columns after creating relational ones in the next refactor or here
        // For now, let's keep them and the ModulesService will populate the new tables from module.json on startup.
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Migration down is not strictly required for baseline but good practice
    }
}
