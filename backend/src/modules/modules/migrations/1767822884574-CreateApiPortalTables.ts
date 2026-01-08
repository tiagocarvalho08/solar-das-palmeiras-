import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateApiPortalTables1767822884574 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Module APIs
        await queryRunner.query(`
            CREATE TABLE "module_apis" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "moduleId" uuid NOT NULL,
                "name" character varying NOT NULL,
                "description" text,
                "system" character varying,
                "business_domain" character varying,
                "type" character varying NOT NULL DEFAULT 'interna',
                "environment" character varying NOT NULL DEFAULT 'dev',
                "base_url" character varying NOT NULL,
                "version" character varying NOT NULL DEFAULT '1.0.0',
                "status" character varying NOT NULL DEFAULT 'ativa',
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_module_apis" PRIMARY KEY ("id"),
                CONSTRAINT "FK_module_apis_module" FOREIGN KEY ("moduleId") REFERENCES "modules"("id") ON DELETE CASCADE
            )
        `);

        // Module Api Endpoints
        await queryRunner.query(`
            CREATE TABLE "module_api_endpoints" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "apiId" uuid NOT NULL,
                "method" character varying NOT NULL,
                "path" character varying NOT NULL,
                "description" text,
                "request_payload_schema" text,
                "request_example" text,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_module_api_endpoints" PRIMARY KEY ("id"),
                CONSTRAINT "FK_module_api_endpoints_api" FOREIGN KEY ("apiId") REFERENCES "module_apis"("id") ON DELETE CASCADE
            )
        `);

        // Module Api Parameters
        await queryRunner.query(`
            CREATE TABLE "module_api_parameters" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "endpointId" uuid NOT NULL,
                "name" character varying NOT NULL,
                "source" character varying NOT NULL DEFAULT 'query',
                "description" text,
                "required" boolean NOT NULL DEFAULT false,
                "example" text,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_module_api_parameters" PRIMARY KEY ("id"),
                CONSTRAINT "FK_module_api_parameters_endpoint" FOREIGN KEY ("endpointId") REFERENCES "module_api_endpoints"("id") ON DELETE CASCADE
            )
        `);

        // Module Api Headers
        await queryRunner.query(`
            CREATE TABLE "module_api_headers" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "endpointId" uuid NOT NULL,
                "name" character varying NOT NULL,
                "source" character varying NOT NULL DEFAULT 'request',
                "description" text,
                "required" boolean NOT NULL DEFAULT false,
                "example" text,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_module_api_headers" PRIMARY KEY ("id"),
                CONSTRAINT "FK_module_api_headers_endpoint" FOREIGN KEY ("endpointId") REFERENCES "module_api_endpoints"("id") ON DELETE CASCADE
            )
        `);

        // Module Api Responses
        await queryRunner.query(`
            CREATE TABLE "module_api_responses" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "endpointId" uuid NOT NULL,
                "statusCode" integer NOT NULL,
                "description" text,
                "body_example" text,
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                CONSTRAINT "PK_module_api_responses" PRIMARY KEY ("id"),
                CONSTRAINT "FK_module_api_responses_endpoint" FOREIGN KEY ("endpointId") REFERENCES "module_api_endpoints"("id") ON DELETE CASCADE
            )
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "module_api_responses"`);
        await queryRunner.query(`DROP TABLE "module_api_headers"`);
        await queryRunner.query(`DROP TABLE "module_api_parameters"`);
        await queryRunner.query(`DROP TABLE "module_api_endpoints"`);
        await queryRunner.query(`DROP TABLE "module_apis"`);
    }

}
