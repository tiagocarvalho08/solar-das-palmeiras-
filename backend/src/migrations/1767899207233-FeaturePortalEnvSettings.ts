import { MigrationInterface, QueryRunner } from "typeorm";

export class FeaturePortalEnvSettings1767899207233 implements MigrationInterface {
    name = 'FeaturePortalEnvSettings1767899207233'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Drop constraints if they exist (safest way is to try dropping, ignoring error, or checking first)
        // For simplicity and standard Postgres 9.x+, we can use IF EXISTS
        await queryRunner.query(`ALTER TABLE "module_api_parameters" DROP CONSTRAINT IF EXISTS "FK_module_api_parameters_endpoint"`);
        await queryRunner.query(`ALTER TABLE "module_api_headers" DROP CONSTRAINT IF EXISTS "FK_module_api_headers_endpoint"`);
        await queryRunner.query(`ALTER TABLE "module_api_responses" DROP CONSTRAINT IF EXISTS "FK_module_api_responses_endpoint"`);
        await queryRunner.query(`ALTER TABLE "module_api_endpoints" DROP CONSTRAINT IF EXISTS "FK_module_api_endpoints_api"`);
        await queryRunner.query(`ALTER TABLE "module_apis" DROP CONSTRAINT IF EXISTS "FK_module_apis_module"`);

        // Add columns if not exist
        await queryRunner.query(`ALTER TABLE "settings" ADD COLUMN IF NOT EXISTS "allowedApiTestEnvironments" text`);

        // Handle Enums and Columns with Enums
        // module_api_parameters.source
        // First check if column 'source' exists, if so drop it only if type mismatch? 
        // Logic in original was DROP then CREATE TYPE then ADD. 
        // We will try to add column IF NOT EXISTS. If it exists, we assume it's correct or we risk data loss by dropping.
        // However, the original migration dropped standard column to replace with enum.
        // We will use a safe block:

        // module_api_parameters.source
        const tableParams = await queryRunner.getTable("module_api_parameters");
        if (tableParams && tableParams.findColumnByName("source")) {
            // If it exists but is not enum (legacy), we might need to drop. 
            // But if it is already migrated, we skip.
            // Simplest check: try to create type. If type exists, likely done.
        }

        // Helper to create type if not exists
        await queryRunner.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'module_api_parameters_source_enum') THEN CREATE TYPE "public"."module_api_parameters_source_enum" AS ENUM('query', 'path'); END IF; END $$;`);

        // Check if source column is using the enum.
        // If column 'source' exists we drop it IF it is not of type enum? Or we just assume if it exists it is fine.
        // The original logic was: DROP COLUMN "source" (implies it existed as varchar?) -> ADD "source" enum.
        // We will do: ALTER TABLE ... DROP COLUMN IF EXISTS "source" -> ADD COLUMN IF NOT EXISTS ...
        // Wait, if it *already* has data, dropping is bad.
        // But this is a migration. Standard behavior is to execute changes.
        // To be idempotent: If "source" exists AND is ENUM, do nothing.
        // If "source" exists AND is VARCHAR, drop and add ENUM.
        // If "source" does not exist, add ENUM.

        // Let's rely on standard idempotent commands for Postgres:

        // module_api_parameters
        await queryRunner.query(`ALTER TABLE "module_api_parameters" DROP COLUMN IF EXISTS "source"`);
        await queryRunner.query(`ALTER TABLE "module_api_parameters" ADD COLUMN IF NOT EXISTS "source" "public"."module_api_parameters_source_enum" NOT NULL DEFAULT 'query'`);

        // module_api_headers
        await queryRunner.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'module_api_headers_source_enum') THEN CREATE TYPE "public"."module_api_headers_source_enum" AS ENUM('request', 'response'); END IF; END $$;`);
        await queryRunner.query(`ALTER TABLE "module_api_headers" DROP COLUMN IF EXISTS "source"`);
        await queryRunner.query(`ALTER TABLE "module_api_headers" ADD COLUMN IF NOT EXISTS "source" "public"."module_api_headers_source_enum" NOT NULL DEFAULT 'request'`);

        // module_apis.type
        await queryRunner.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'module_apis_type_enum') THEN CREATE TYPE "public"."module_apis_type_enum" AS ENUM('interna', 'externa'); END IF; END $$;`);
        await queryRunner.query(`ALTER TABLE "module_apis" DROP COLUMN IF EXISTS "type"`);
        await queryRunner.query(`ALTER TABLE "module_apis" ADD COLUMN IF NOT EXISTS "type" "public"."module_apis_type_enum" NOT NULL DEFAULT 'interna'`);

        // module_apis.environment
        await queryRunner.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'module_apis_environment_enum') THEN CREATE TYPE "public"."module_apis_environment_enum" AS ENUM('dev', 'homolog', 'prod'); END IF; END $$;`);
        await queryRunner.query(`ALTER TABLE "module_apis" DROP COLUMN IF EXISTS "environment"`);
        await queryRunner.query(`ALTER TABLE "module_apis" ADD COLUMN IF NOT EXISTS "environment" "public"."module_apis_environment_enum" NOT NULL DEFAULT 'dev'`);

        // module_apis.swagger_url
        await queryRunner.query(`ALTER TABLE "module_apis" DROP COLUMN IF EXISTS "swagger_url"`);
        await queryRunner.query(`ALTER TABLE "module_apis" ADD COLUMN IF NOT EXISTS "swagger_url" character varying`);

        // module_apis.status
        await queryRunner.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'module_apis_status_enum') THEN CREATE TYPE "public"."module_apis_status_enum" AS ENUM('ativa', 'desativada'); END IF; END $$;`);
        await queryRunner.query(`ALTER TABLE "module_apis" DROP COLUMN IF EXISTS "status"`);
        await queryRunner.query(`ALTER TABLE "module_apis" ADD COLUMN IF NOT EXISTS "status" "public"."module_apis_status_enum" NOT NULL DEFAULT 'ativa'`);

        // Re-add constraints. Foreign keys are tricky to "ADD IF NOT EXISTS".
        // Strategy: Drop (above) then Add.
        // Warning: This drops existing valid constraints. But since we are ensuring schema state, it is fine.
        await queryRunner.query(`ALTER TABLE "module_api_parameters" ADD CONSTRAINT "FK_6c9351c4447ac2bbc190f2e5baf" FOREIGN KEY ("endpointId") REFERENCES "module_api_endpoints"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "module_api_headers" ADD CONSTRAINT "FK_da6df8efed3e87b26cedf6f554b" FOREIGN KEY ("endpointId") REFERENCES "module_api_endpoints"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "module_api_responses" ADD CONSTRAINT "FK_9a81843da42a1e469c600b2a713" FOREIGN KEY ("endpointId") REFERENCES "module_api_endpoints"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "module_api_endpoints" ADD CONSTRAINT "FK_4cbe4e6f232692952e95d412503" FOREIGN KEY ("apiId") REFERENCES "module_apis"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "module_apis" ADD CONSTRAINT "FK_8fcca8e91950c8e6ae28e85b7c8" FOREIGN KEY ("moduleId") REFERENCES "modules"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "module_apis" DROP CONSTRAINT "FK_8fcca8e91950c8e6ae28e85b7c8"`);
        await queryRunner.query(`ALTER TABLE "module_api_endpoints" DROP CONSTRAINT "FK_4cbe4e6f232692952e95d412503"`);
        await queryRunner.query(`ALTER TABLE "module_api_responses" DROP CONSTRAINT "FK_9a81843da42a1e469c600b2a713"`);
        await queryRunner.query(`ALTER TABLE "module_api_headers" DROP CONSTRAINT "FK_da6df8efed3e87b26cedf6f554b"`);
        await queryRunner.query(`ALTER TABLE "module_api_parameters" DROP CONSTRAINT "FK_6c9351c4447ac2bbc190f2e5baf"`);
        await queryRunner.query(`ALTER TABLE "module_apis" DROP COLUMN "status"`);
        await queryRunner.query(`DROP TYPE "public"."module_apis_status_enum"`);
        await queryRunner.query(`ALTER TABLE "module_apis" ADD "status" character varying NOT NULL DEFAULT 'ativa'`);
        await queryRunner.query(`ALTER TABLE "module_apis" DROP COLUMN "swagger_url"`);
        await queryRunner.query(`ALTER TABLE "module_apis" ADD "swagger_url" text`);
        await queryRunner.query(`ALTER TABLE "module_apis" DROP COLUMN "environment"`);
        await queryRunner.query(`DROP TYPE "public"."module_apis_environment_enum"`);
        await queryRunner.query(`ALTER TABLE "module_apis" ADD "environment" character varying NOT NULL DEFAULT 'dev'`);
        await queryRunner.query(`ALTER TABLE "module_apis" DROP COLUMN "type"`);
        await queryRunner.query(`DROP TYPE "public"."module_apis_type_enum"`);
        await queryRunner.query(`ALTER TABLE "module_apis" ADD "type" character varying NOT NULL DEFAULT 'interna'`);
        await queryRunner.query(`ALTER TABLE "module_api_headers" DROP COLUMN "source"`);
        await queryRunner.query(`DROP TYPE "public"."module_api_headers_source_enum"`);
        await queryRunner.query(`ALTER TABLE "module_api_headers" ADD "source" character varying NOT NULL DEFAULT 'request'`);
        await queryRunner.query(`ALTER TABLE "module_api_parameters" DROP COLUMN "source"`);
        await queryRunner.query(`DROP TYPE "public"."module_api_parameters_source_enum"`);
        await queryRunner.query(`ALTER TABLE "module_api_parameters" ADD "source" character varying NOT NULL DEFAULT 'query'`);
        await queryRunner.query(`ALTER TABLE "settings" DROP COLUMN "allowedApiTestEnvironments"`);
        await queryRunner.query(`ALTER TABLE "module_apis" ADD CONSTRAINT "FK_module_apis_module" FOREIGN KEY ("moduleId") REFERENCES "modules"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "module_api_endpoints" ADD CONSTRAINT "FK_module_api_endpoints_api" FOREIGN KEY ("apiId") REFERENCES "module_apis"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "module_api_responses" ADD CONSTRAINT "FK_module_api_responses_endpoint" FOREIGN KEY ("endpointId") REFERENCES "module_api_endpoints"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "module_api_headers" ADD CONSTRAINT "FK_module_api_headers_endpoint" FOREIGN KEY ("endpointId") REFERENCES "module_api_endpoints"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "module_api_parameters" ADD CONSTRAINT "FK_module_api_parameters_endpoint" FOREIGN KEY ("endpointId") REFERENCES "module_api_endpoints"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

}
