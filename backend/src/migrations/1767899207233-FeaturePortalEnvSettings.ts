import { MigrationInterface, QueryRunner } from "typeorm";

export class FeaturePortalEnvSettings1767899207233 implements MigrationInterface {
    name = 'FeaturePortalEnvSettings1767899207233'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "module_api_parameters" DROP CONSTRAINT "FK_module_api_parameters_endpoint"`);
        await queryRunner.query(`ALTER TABLE "module_api_headers" DROP CONSTRAINT "FK_module_api_headers_endpoint"`);
        await queryRunner.query(`ALTER TABLE "module_api_responses" DROP CONSTRAINT "FK_module_api_responses_endpoint"`);
        await queryRunner.query(`ALTER TABLE "module_api_endpoints" DROP CONSTRAINT "FK_module_api_endpoints_api"`);
        await queryRunner.query(`ALTER TABLE "module_apis" DROP CONSTRAINT "FK_module_apis_module"`);

        // Check if column exists before adding to avoid error
        const table = await queryRunner.getTable("settings");
        const column = table?.findColumnByName("allowedApiTestEnvironments");
        if (!column) {
            await queryRunner.query(`ALTER TABLE "settings" ADD "allowedApiTestEnvironments" text`);
        }
        await queryRunner.query(`ALTER TABLE "module_api_parameters" DROP COLUMN "source"`);
        await queryRunner.query(`CREATE TYPE "public"."module_api_parameters_source_enum" AS ENUM('query', 'path')`);
        await queryRunner.query(`ALTER TABLE "module_api_parameters" ADD "source" "public"."module_api_parameters_source_enum" NOT NULL DEFAULT 'query'`);
        await queryRunner.query(`ALTER TABLE "module_api_headers" DROP COLUMN "source"`);
        await queryRunner.query(`CREATE TYPE "public"."module_api_headers_source_enum" AS ENUM('request', 'response')`);
        await queryRunner.query(`ALTER TABLE "module_api_headers" ADD "source" "public"."module_api_headers_source_enum" NOT NULL DEFAULT 'request'`);
        await queryRunner.query(`ALTER TABLE "module_apis" DROP COLUMN "type"`);
        await queryRunner.query(`CREATE TYPE "public"."module_apis_type_enum" AS ENUM('interna', 'externa')`);
        await queryRunner.query(`ALTER TABLE "module_apis" ADD "type" "public"."module_apis_type_enum" NOT NULL DEFAULT 'interna'`);
        await queryRunner.query(`ALTER TABLE "module_apis" DROP COLUMN "environment"`);
        await queryRunner.query(`CREATE TYPE "public"."module_apis_environment_enum" AS ENUM('dev', 'homolog', 'prod')`);
        await queryRunner.query(`ALTER TABLE "module_apis" ADD "environment" "public"."module_apis_environment_enum" NOT NULL DEFAULT 'dev'`);
        await queryRunner.query(`ALTER TABLE "module_apis" DROP COLUMN "swagger_url"`);
        await queryRunner.query(`ALTER TABLE "module_apis" ADD "swagger_url" character varying`);
        await queryRunner.query(`ALTER TABLE "module_apis" DROP COLUMN "status"`);
        await queryRunner.query(`CREATE TYPE "public"."module_apis_status_enum" AS ENUM('ativa', 'desativada')`);
        await queryRunner.query(`ALTER TABLE "module_apis" ADD "status" "public"."module_apis_status_enum" NOT NULL DEFAULT 'ativa'`);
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
