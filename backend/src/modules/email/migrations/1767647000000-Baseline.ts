import { MigrationInterface, QueryRunner } from "typeorm";

export class BaselineEmail1767647000000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "email_templates" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "subject" character varying NOT NULL, "body" text NOT NULL, "language" character varying NOT NULL DEFAULT 'pt-BR', "active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_06c564c515d8cdb40b6f3bfbbb4" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "email_logs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "recipient" character varying NOT NULL, "subject" character varying NOT NULL, "status" character varying NOT NULL, "provider" character varying, "error_message" text, "metadata" jsonb, "module_origin" character varying, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "sent_at" TIMESTAMP, CONSTRAINT "PK_999382218924e953a790d340571" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "email_headers" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "content" text NOT NULL, "active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_fd539fee019ae3011130a7dc1cc" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "email_footers" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "content" text NOT NULL, "active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_917ad7e349f46548c74a9fccb71" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "email_blocklist" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "email" character varying NOT NULL, "reason" character varying, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_422aca8599df8af5932b8b3429e" UNIQUE ("email"), CONSTRAINT "PK_db3a7d3fbe2ebe24d29aea5a65b" PRIMARY KEY ("id"))`);

        // Handle footer_id/header_id columns in email_templates if not present
        await queryRunner.query(`ALTER TABLE "email_templates" ADD COLUMN IF NOT EXISTS "header_id" uuid`);
        await queryRunner.query(`ALTER TABLE "email_templates" ADD COLUMN IF NOT EXISTS "footer_id" uuid`);

        await queryRunner.query(`ALTER TABLE "email_templates" DROP CONSTRAINT IF EXISTS "FK_2558b5686bc5f45a3841c0f232a"`);
        await queryRunner.query(`ALTER TABLE "email_templates" DROP CONSTRAINT IF EXISTS "FK_f7866cd650f5cdd82bba2bb8a53"`);

        await queryRunner.query(`ALTER TABLE "email_templates" ADD CONSTRAINT "FK_2558b5686bc5f45a3841c0f232a" FOREIGN KEY ("header_id") REFERENCES "email_headers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "email_templates" ADD CONSTRAINT "FK_f7866cd650f5cdd82bba2bb8a53" FOREIGN KEY ("footer_id") REFERENCES "email_footers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }
}
