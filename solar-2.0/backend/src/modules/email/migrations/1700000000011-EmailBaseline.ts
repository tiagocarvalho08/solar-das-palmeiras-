import { MigrationInterface, QueryRunner } from "typeorm";

export class EmailBaseline1700000000011 implements MigrationInterface {
    name = 'EmailBaseline1700000000011'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Limpeza CASCADE para subida limpa
        await queryRunner.query(`DROP TABLE IF EXISTS "email_blocklist" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "email_templates" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "email_footers" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "email_headers" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "email_logs" CASCADE`);

        await queryRunner.query(`CREATE TABLE "email_headers" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "name" character varying NOT NULL, 
            "content" text NOT NULL, 
            "active" boolean NOT NULL DEFAULT true, 
            "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(), 
            CONSTRAINT "PK_email_headers_id" PRIMARY KEY ("id")
        )`);

        await queryRunner.query(`CREATE TABLE "email_footers" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "name" character varying NOT NULL, 
            "content" text NOT NULL, 
            "active" boolean NOT NULL DEFAULT true, 
            "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(), 
            CONSTRAINT "PK_email_footers_id" PRIMARY KEY ("id")
        )`);

        await queryRunner.query(`CREATE TABLE "email_templates" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "name" character varying NOT NULL, 
            "subject" character varying NOT NULL, 
            "body" text NOT NULL, 
            "language" character varying NOT NULL DEFAULT 'pt-BR', 
            "active" boolean NOT NULL DEFAULT true, 
            "header_id" uuid,
            "footer_id" uuid,
            "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(), 
            CONSTRAINT "PK_email_templates_id" PRIMARY KEY ("id"),
            CONSTRAINT "FK_email_templates_header" FOREIGN KEY ("header_id") REFERENCES "email_headers"("id") ON DELETE SET NULL,
            CONSTRAINT "FK_email_templates_footer" FOREIGN KEY ("footer_id") REFERENCES "email_footers"("id") ON DELETE SET NULL
        )`);

        await queryRunner.query(`CREATE TABLE "email_logs" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "recipient" character varying NOT NULL, 
            "subject" character varying NOT NULL, 
            "status" character varying NOT NULL, 
            "provider" character varying, 
            "error_message" text, 
            "metadata" jsonb, 
            "module_origin" character varying, 
            "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "sent_at" TIMESTAMP, 
            CONSTRAINT "PK_email_logs_id" PRIMARY KEY ("id")
        )`);

        await queryRunner.query(`CREATE TABLE "email_blocklist" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "email" character varying NOT NULL, 
            "reason" character varying, 
            "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
            CONSTRAINT "UQ_email_blocklist_email" UNIQUE ("email"), 
            CONSTRAINT "PK_email_blocklist_id" PRIMARY KEY ("id")
        )`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }
}
