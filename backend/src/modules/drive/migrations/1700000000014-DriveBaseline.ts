import { MigrationInterface, QueryRunner } from "typeorm";

export class DriveBaseline1700000000014 implements MigrationInterface {
    name = 'DriveBaseline1700000000014'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Limpeza CASCADE para subida limpa
        await queryRunner.query(`DROP TABLE IF EXISTS "drive_file_versions" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "drive_files" CASCADE`);
        await queryRunner.query(`DROP TYPE IF EXISTS "public"."drive_files_access_type_enum" CASCADE`);

        await queryRunner.query(`CREATE TYPE "public"."drive_files_access_type_enum" AS ENUM('public', 'restricted')`);

        await queryRunner.query(`CREATE TABLE "drive_files" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "name" character varying NOT NULL, 
            "description" text, 
            "access_type" "public"."drive_files_access_type_enum" NOT NULL DEFAULT 'restricted', 
            "origin_module" character varying, 
            "current_version" integer NOT NULL DEFAULT 1, 
            "active" boolean NOT NULL DEFAULT true, 
            "last_accessed_at" TIMESTAMP, 
            "is_purged" boolean NOT NULL DEFAULT false, 
            "deleted_at" TIMESTAMP, 
            "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "last_version_id" uuid, 
            CONSTRAINT "PK_drive_files_id" PRIMARY KEY ("id")
        )`);

        await queryRunner.query(`CREATE TABLE "drive_file_versions" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "file_id" uuid NOT NULL, 
            "version_number" integer NOT NULL, 
            "description" text, 
            "storage_path" character varying NOT NULL, 
            "mime_type" character varying NOT NULL, 
            "size" bigint NOT NULL, 
            "adding_module" character varying, 
            "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
            CONSTRAINT "PK_drive_file_versions_id" PRIMARY KEY ("id")
        )`);

        await queryRunner.query(`ALTER TABLE "drive_files" ADD CONSTRAINT "FK_drive_files_last_version" FOREIGN KEY ("last_version_id") REFERENCES "drive_file_versions"("id") ON DELETE SET NULL`);
        await queryRunner.query(`ALTER TABLE "drive_file_versions" ADD CONSTRAINT "FK_drive_file_versions_file" FOREIGN KEY ("file_id") REFERENCES "drive_files"("id") ON DELETE CASCADE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }
}
