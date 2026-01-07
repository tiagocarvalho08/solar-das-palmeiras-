import { MigrationInterface, QueryRunner } from "typeorm";

export class CreatePositionsTable1767755162634 implements MigrationInterface {
    name = 'CreatePositionsTable1767755162634'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."position_items_type_enum" AS ENUM('RESPONSIBILITY', 'TECH_SKILL', 'BEHAVIOR_SKILL', 'MANDATORY_REQ', 'DESIRABLE_REQ')`);
        await queryRunner.query(`CREATE TABLE "position_items" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "type" "public"."position_items_type_enum" NOT NULL, "content" text NOT NULL, "position_id" uuid NOT NULL, CONSTRAINT "PK_5f05c7cfca2f79436a130177f80" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."positions_status_enum" AS ENUM('ACTIVE', 'INACTIVE')`);
        await queryRunner.query(`CREATE TABLE "positions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "name" character varying NOT NULL, "description" text, "job_family" character varying, "career_track" character varying, "level" character varying, "seniority" character varying, "scope" text, "autonomy_degree" text, "decision_making_degree" text, "progression_criteria" text, "evaluation_criteria" text, "delivery_expectations" text, "min_experience" text, "is_promotion_eligible" boolean NOT NULL DEFAULT true, "valid_from" date NOT NULL, "valid_to" date, "status" "public"."positions_status_enum" NOT NULL DEFAULT 'ACTIVE', "previous_position_id" uuid, "next_position_id" uuid, "organizational_unit_id" uuid, "workload_hours_daily" integer, CONSTRAINT "UQ_5c70dc5aa01e351730e4ffc929c" UNIQUE ("name"), CONSTRAINT "PK_17e4e62ccd5749b289ae3fae6f3" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "position_items" ADD CONSTRAINT "FK_1e1eecef37474f77c9c06eb0728" FOREIGN KEY ("position_id") REFERENCES "positions"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "positions" ADD CONSTRAINT "FK_d4cb9c1192f6ca1462b8361475b" FOREIGN KEY ("previous_position_id") REFERENCES "positions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "positions" ADD CONSTRAINT "FK_514499dc7f9c68c689c101e2223" FOREIGN KEY ("next_position_id") REFERENCES "positions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "positions" ADD CONSTRAINT "FK_be25c7bef084ae6106809c69e24" FOREIGN KEY ("organizational_unit_id") REFERENCES "organizational_units"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "positions" DROP CONSTRAINT "FK_be25c7bef084ae6106809c69e24"`);
        await queryRunner.query(`ALTER TABLE "positions" DROP CONSTRAINT "FK_514499dc7f9c68c689c101e2223"`);
        await queryRunner.query(`ALTER TABLE "positions" DROP CONSTRAINT "FK_d4cb9c1192f6ca1462b8361475b"`);
        await queryRunner.query(`ALTER TABLE "position_items" DROP CONSTRAINT "FK_1e1eecef37474f77c9c06eb0728"`);
        await queryRunner.query(`DROP TABLE "positions"`);
        await queryRunner.query(`DROP TYPE "public"."positions_status_enum"`);
        await queryRunner.query(`DROP TABLE "position_items"`);
        await queryRunner.query(`DROP TYPE "public"."position_items_type_enum"`);
    }

}
