import { MigrationInterface, QueryRunner } from "typeorm";

export class ModulesBaseline1700000000000 implements MigrationInterface {
    name = 'ModulesBaseline1700000000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Limpeza CASCADE para subida limpa
        await queryRunner.query(`DROP TABLE IF EXISTS "modules_dependencies" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "modules_menu_item_permissions" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "modules_menu_items" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "modules_module_releases" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "modules_module_api_permissions" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "modules_module_api_responses" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "modules_module_api_headers" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "modules_module_api_parameters" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "modules_module_api_endpoints" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "modules_module_apis" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "modules_base_modules" CASCADE`);

        await queryRunner.query(`DROP TYPE IF EXISTS "public"."modules_module_apis_type_enum" CASCADE`);
        await queryRunner.query(`DROP TYPE IF EXISTS "public"."modules_module_apis_environment_enum" CASCADE`);
        await queryRunner.query(`DROP TYPE IF EXISTS "public"."modules_module_apis_status_enum" CASCADE`);
        await queryRunner.query(`DROP TYPE IF EXISTS "public"."modules_module_api_parameters_source_enum" CASCADE`);
        await queryRunner.query(`DROP TYPE IF EXISTS "public"."modules_module_api_headers_source_enum" CASCADE`);

        // 1. Create Enums
        await queryRunner.query(`CREATE TYPE "public"."modules_module_apis_type_enum" AS ENUM('interna', 'externa', 'publica')`);
        await queryRunner.query(`CREATE TYPE "public"."modules_module_apis_environment_enum" AS ENUM('dev', 'homolog', 'prod')`);
        await queryRunner.query(`CREATE TYPE "public"."modules_module_apis_status_enum" AS ENUM('ativa', 'desativada')`);
        await queryRunner.query(`CREATE TYPE "public"."modules_module_api_parameters_source_enum" AS ENUM('query', 'path')`);
        await queryRunner.query(`CREATE TYPE "public"."modules_module_api_headers_source_enum" AS ENUM('request', 'response')`);

        // 2. Create Base Modules Table
        await queryRunner.query(`CREATE TABLE "modules_base_modules" (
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

        // 3. Create Relational Tables
        await queryRunner.query(`CREATE TABLE "modules_menu_items" (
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

        await queryRunner.query(`CREATE TABLE "modules_menu_item_permissions" (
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

        await queryRunner.query(`CREATE TABLE "modules_dependencies" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "module_id" uuid NOT NULL,
            "dependency_module_id" character varying NOT NULL,
            "dependency_name" character varying,
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "PK_modules_dependencies_id" PRIMARY KEY ("id"),
            CONSTRAINT "FK_modules_dependencies_module" FOREIGN KEY ("module_id") REFERENCES "modules_base_modules"("id") ON DELETE CASCADE
        )`);

        // 4. API Registry Tables
        await queryRunner.query(`CREATE TABLE "modules_module_apis" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "module_id" uuid NOT NULL,
            "name" character varying NOT NULL,
            "description" text,
            "system" character varying,
            "business_domain" character varying,
            "type" "public"."modules_module_apis_type_enum" NOT NULL DEFAULT 'interna',
            "environment" "public"."modules_module_apis_environment_enum" NOT NULL DEFAULT 'dev',
            "base_url" character varying NOT NULL,
            "swagger_url" character varying,
            "version" character varying NOT NULL DEFAULT '1.0.0',
            "status" "public"."modules_module_apis_status_enum" NOT NULL DEFAULT 'ativa',
            "context_path" character varying,
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "PK_modules_module_apis_id" PRIMARY KEY ("id"),
            CONSTRAINT "FK_modules_module_apis_module" FOREIGN KEY ("module_id") REFERENCES "modules_base_modules"("id") ON DELETE CASCADE
        )`);

        await queryRunner.query(`CREATE TABLE "modules_module_api_endpoints" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "api_id" uuid NOT NULL,
            "path" character varying NOT NULL,
            "method" character varying NOT NULL,
            "description" text,
            "request_payload_schema" text,
            "request_example" text,
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "PK_modules_module_api_endpoints_id" PRIMARY KEY ("id"),
            CONSTRAINT "FK_modules_module_api_endpoints_api" FOREIGN KEY ("api_id") REFERENCES "modules_module_apis"("id") ON DELETE CASCADE
        )`);

        await queryRunner.query(`CREATE TABLE "modules_module_api_parameters" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "endpoint_id" uuid NOT NULL,
            "name" character varying NOT NULL,
            "source" "public"."modules_module_api_parameters_source_enum" NOT NULL DEFAULT 'query',
            "required" boolean NOT NULL DEFAULT false,
            "type" character varying,
            "example" text,
            "description" text,
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "PK_modules_module_api_parameters_id" PRIMARY KEY ("id"),
            CONSTRAINT "FK_modules_module_api_parameters_endpoint" FOREIGN KEY ("endpoint_id") REFERENCES "modules_module_api_endpoints"("id") ON DELETE CASCADE
        )`);

        await queryRunner.query(`CREATE TABLE "modules_module_api_headers" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "endpoint_id" uuid NOT NULL,
            "name" character varying NOT NULL,
            "source" "public"."modules_module_api_headers_source_enum" NOT NULL DEFAULT 'request',
            "required" boolean NOT NULL DEFAULT false,
            "example" text,
            "description" text,
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "PK_modules_module_api_headers_id" PRIMARY KEY ("id"),
            CONSTRAINT "FK_modules_module_api_headers_endpoint" FOREIGN KEY ("endpoint_id") REFERENCES "modules_module_api_endpoints"("id") ON DELETE CASCADE
        )`);

        await queryRunner.query(`CREATE TABLE "modules_module_api_responses" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "endpoint_id" uuid NOT NULL,
            "status_code" integer NOT NULL,
            "description" text,
            "body_schema" text,
            "body_example" text,
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "PK_modules_module_api_responses_id" PRIMARY KEY ("id"),
            CONSTRAINT "FK_modules_module_api_responses_endpoint" FOREIGN KEY ("endpoint_id") REFERENCES "modules_module_api_endpoints"("id") ON DELETE CASCADE
        )`);

        await queryRunner.query(`CREATE TABLE "modules_module_api_permissions" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "api_id" uuid NOT NULL,
            "method" character varying NOT NULL,
            "permission_key" character varying NOT NULL,
            "description" text,
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "PK_modules_module_api_permissions_id" PRIMARY KEY ("id"),
            CONSTRAINT "FK_modules_module_api_permissions_api" FOREIGN KEY ("api_id") REFERENCES "modules_module_apis"("id") ON DELETE CASCADE
        )`);

        await queryRunner.query(`CREATE TABLE "modules_module_releases" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "module_id" uuid NOT NULL,
            "version" character varying NOT NULL,
            "notes" text,
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "PK_modules_module_releases_id" PRIMARY KEY ("id"),
            CONSTRAINT "FK_modules_module_releases_module" FOREIGN KEY ("module_id") REFERENCES "modules_base_modules"("id") ON DELETE CASCADE
        )`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }
}
