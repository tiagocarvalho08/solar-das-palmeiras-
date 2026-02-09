import { MigrationInterface, QueryRunner } from "typeorm";

export class CreatePortalTables1770408305268 implements MigrationInterface {
    name = 'CreatePortalTables1770408305268'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."pages_portal__status_enum" AS ENUM('DRAFT', 'PUBLISHED')`);
        await queryRunner.query(`CREATE TABLE "pages_portal_" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "slug" character varying NOT NULL, "title" character varying NOT NULL, "status" "public"."pages_portal__status_enum" NOT NULL DEFAULT 'DRAFT', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_72831dfc3f27b98bd36d221429b" UNIQUE ("slug"), CONSTRAINT "PK_e88c68bbda020fb7473977404be" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "sessions_portal_" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "page_id" uuid NOT NULL, "session_type" character varying NOT NULL, "order_index" integer NOT NULL DEFAULT '0', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, CONSTRAINT "PK_8ee3a8d3255b5b46caeb99f1278" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "history_portal_" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "page_id" uuid NOT NULL, "version_number" integer NOT NULL, "created_by_user_id" character varying NOT NULL, "created_by_user_name" character varying, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "description" text, CONSTRAINT "PK_1021b67ab769cfe2b8b9686cdc3" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."fields_portal__field_type_enum" AS ENUM('TEXT', 'IMAGE', 'ROUTE')`);
        await queryRunner.query(`CREATE TABLE "fields_portal_" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "session_id" uuid NOT NULL, "field_key" character varying NOT NULL, "field_type" "public"."fields_portal__field_type_enum" NOT NULL DEFAULT 'TEXT', "text_value" text, "image_id" uuid, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_eea89957bf8bd9e5755f2e4a566" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "sessions_portal_" ADD CONSTRAINT "FK_97266594e9c7bde7a4d80a97b3e" FOREIGN KEY ("page_id") REFERENCES "pages_portal_"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "history_portal_" ADD CONSTRAINT "FK_2356f2f7488cf2de53bb2fc3b9a" FOREIGN KEY ("page_id") REFERENCES "pages_portal_"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "fields_portal_" ADD CONSTRAINT "FK_f6b8dbc932f9459b843963108a7" FOREIGN KEY ("session_id") REFERENCES "sessions_portal_"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "fields_portal_" DROP CONSTRAINT "FK_f6b8dbc932f9459b843963108a7"`);
        await queryRunner.query(`ALTER TABLE "history_portal_" DROP CONSTRAINT "FK_2356f2f7488cf2de53bb2fc3b9a"`);
        await queryRunner.query(`ALTER TABLE "sessions_portal_" DROP CONSTRAINT "FK_97266594e9c7bde7a4d80a97b3e"`);
        await queryRunner.query(`DROP TABLE "fields_portal_"`);
        await queryRunner.query(`DROP TYPE "public"."fields_portal__field_type_enum"`);
        await queryRunner.query(`DROP TABLE "history_portal_"`);
        await queryRunner.query(`DROP TABLE "sessions_portal_"`);
        await queryRunner.query(`DROP TABLE "pages_portal_"`);
        await queryRunner.query(`DROP TYPE "public"."pages_portal__status_enum"`);
    }

}
