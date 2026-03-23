import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateBackgroundJobsTable1772817997456 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."background_job_status_enum" AS ENUM('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED')`);
        await queryRunner.query(`CREATE TABLE "background_jobs" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "type" character varying(100) NOT NULL, "payload" json NOT NULL, "status" "public"."background_job_status_enum" NOT NULL DEFAULT 'PENDING', "attempts" integer NOT NULL DEFAULT 0, "error" text, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_background_jobs_id" PRIMARY KEY ("id"))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "background_jobs"`);
        await queryRunner.query(`DROP TYPE "public"."background_job_status_enum"`);
    }

}
