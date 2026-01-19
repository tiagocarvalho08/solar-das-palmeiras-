import { MigrationInterface, QueryRunner } from "typeorm";

export class AddReadmeToModules1768850930398 implements MigrationInterface {
    name = 'AddReadmeToModules1768850930398'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "email_templates" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "subject" character varying NOT NULL, "body" text NOT NULL, "language" character varying NOT NULL DEFAULT 'pt-BR', "active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_06c564c515d8cdb40b6f3bfbbb4" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "email_logs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "recipient" character varying NOT NULL, "subject" character varying NOT NULL, "status" character varying NOT NULL, "provider" character varying, "error_message" text, "metadata" jsonb, "module_origin" character varying, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "sent_at" TIMESTAMP, CONSTRAINT "PK_999382218924e953a790d340571" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "email_headers" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "content" text NOT NULL, "active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_fd539fee019ae3011130a7dc1cc" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "email_footers" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "content" text NOT NULL, "active" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_917ad7e349f46548c74a9fccb71" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "email_blocklist" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "email" character varying NOT NULL, "reason" character varying, "created_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_422aca8599df8af5932b8b3429e" UNIQUE ("email"), CONSTRAINT "PK_db3a7d3fbe2ebe24d29aea5a65b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "modules" ADD "readme" text`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "modules" DROP COLUMN "readme"`);
        await queryRunner.query(`DROP TABLE "email_blocklist"`);
        await queryRunner.query(`DROP TABLE "email_footers"`);
        await queryRunner.query(`DROP TABLE "email_headers"`);
        await queryRunner.query(`DROP TABLE "email_logs"`);
        await queryRunner.query(`DROP TABLE "email_templates"`);
    }

}
