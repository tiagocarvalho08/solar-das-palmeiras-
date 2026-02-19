import { MigrationInterface, QueryRunner } from "typeorm";

export class PortalBaseline1700000000001 implements MigrationInterface {
    name = 'PortalBaseline1700000000001'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Limpeza CASCADE para subida limpa
        await queryRunner.query(`DROP TABLE IF EXISTS "fields_portal_" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "history_portal_" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "sessions_portal_" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "pages_portal_" CASCADE`);
        await queryRunner.query(`DROP TYPE IF EXISTS "public"."fields_portal__field_type_enum" CASCADE`);
        await queryRunner.query(`DROP TYPE IF EXISTS "public"."pages_portal__status_enum" CASCADE`);

        await queryRunner.query(`CREATE TYPE "public"."pages_portal__status_enum" AS ENUM('DRAFT', 'PUBLISHED')`);
        await queryRunner.query(`CREATE TABLE "pages_portal_" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "slug" character varying NOT NULL, 
            "title" character varying NOT NULL, 
            "status" "public"."pages_portal__status_enum" NOT NULL DEFAULT 'DRAFT', 
            "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(), 
            CONSTRAINT "UQ_pages_portal_slug" UNIQUE ("slug"), 
            CONSTRAINT "PK_pages_portal_id" PRIMARY KEY ("id")
        )`);

        await queryRunner.query(`CREATE TABLE "sessions_portal_" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "page_id" uuid NOT NULL, 
            "session_type" character varying NOT NULL, 
            "order_index" integer NOT NULL DEFAULT '0', 
            "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "deleted_at" TIMESTAMP, 
            CONSTRAINT "PK_sessions_portal_id" PRIMARY KEY ("id")
        )`);

        await queryRunner.query(`CREATE TABLE "history_portal_" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "page_id" uuid NOT NULL, 
            "version_number" integer NOT NULL, 
            "created_by_user_id" character varying NOT NULL, 
            "created_by_user_name" character varying, 
            "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "description" text, 
            CONSTRAINT "PK_history_portal_id" PRIMARY KEY ("id")
        )`);

        await queryRunner.query(`CREATE TYPE "public"."fields_portal__field_type_enum" AS ENUM('TEXT', 'IMAGE', 'ROUTE')`);
        await queryRunner.query(`CREATE TABLE "fields_portal_" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "session_id" uuid NOT NULL, 
            "field_key" character varying NOT NULL, 
            "field_type" "public"."fields_portal__field_type_enum" NOT NULL DEFAULT 'TEXT', 
            "text_value" text, 
            "image_id" uuid, 
            "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(), 
            CONSTRAINT "PK_fields_portal_id" PRIMARY KEY ("id")
        )`);

        await queryRunner.query(`ALTER TABLE "sessions_portal_" ADD CONSTRAINT "FK_sessions_portal_page" FOREIGN KEY ("page_id") REFERENCES "pages_portal_"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "history_portal_" ADD CONSTRAINT "FK_history_portal_page" FOREIGN KEY ("page_id") REFERENCES "pages_portal_"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "fields_portal_" ADD CONSTRAINT "FK_fields_portal_session" FOREIGN KEY ("session_id") REFERENCES "sessions_portal_"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }
}
