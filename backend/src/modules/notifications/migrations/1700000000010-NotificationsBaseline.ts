import { MigrationInterface, QueryRunner } from "typeorm";

export class NotificationsBaseline1700000000010 implements MigrationInterface {
    name = 'NotificationsBaseline1700000000010'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Limpeza CASCADE para subida limpa
        await queryRunner.query(`DROP TABLE IF EXISTS "notifications" CASCADE`);
        await queryRunner.query(`DROP TYPE IF EXISTS "public"."notifications_type_enum" CASCADE`);

        await queryRunner.query(`CREATE TYPE "public"."notifications_type_enum" AS ENUM('INFO', 'WARNING', 'ERROR', 'SUCCESS')`);
        await queryRunner.query(`CREATE TABLE "notifications" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "title" character varying NOT NULL, 
            "message" text NOT NULL, 
            "type" "public"."notifications_type_enum" NOT NULL DEFAULT 'INFO', 
            "read" boolean NOT NULL DEFAULT false, 
            "userId" character varying, 
            "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(), 
            CONSTRAINT "PK_notifications_id" PRIMARY KEY ("id")
        )`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }
}
