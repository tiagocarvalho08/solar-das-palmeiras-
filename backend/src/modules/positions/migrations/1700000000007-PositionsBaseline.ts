import { MigrationInterface, QueryRunner } from "typeorm";

export class PositionsBaseline1700000000007 implements MigrationInterface {
    name = 'PositionsBaseline1700000000007'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Limpeza CASCADE para subida limpa
        await queryRunner.query(`DROP TABLE IF EXISTS "positions_items" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "positions_base" CASCADE`);
        await queryRunner.query(`DROP TYPE IF EXISTS "public"."positions_base_status_enum" CASCADE`);
        await queryRunner.query(`DROP TYPE IF EXISTS "public"."positions_items_type_enum" CASCADE`);

        await queryRunner.query(`CREATE TYPE "public"."positions_base_status_enum" AS ENUM('ACTIVE', 'INACTIVE')`);
        await queryRunner.query(`CREATE TYPE "public"."positions_items_type_enum" AS ENUM('RESPONSIBILITY', 'TECH_SKILL', 'BEHAVIOR_SKILL', 'MANDATORY_REQ', 'DESIRABLE_REQ')`);

        await queryRunner.query(`CREATE TABLE "positions_base" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "name" character varying NOT NULL,
            "description" text,
            "job_family" character varying,
            "career_track" character varying,
            "level" character varying,
            "seniority" character varying,
            "scope" text,
            "autonomy_degree" text,
            "decision_making_degree" text,
            "progression_criteria" text,
            "evaluation_criteria" text,
            "delivery_expectations" text,
            "min_experience" text,
            "is_promotion_eligible" boolean NOT NULL DEFAULT true,
            "valid_from" date NOT NULL,
            "valid_to" date,
            "status" "public"."positions_base_status_enum" NOT NULL DEFAULT 'ACTIVE',
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            "previous_position_id" uuid,
            "next_position_id" uuid,
            "organizational_unit_id" uuid,
            "workload_hours_daily" integer,
            CONSTRAINT "PK_positions_id" PRIMARY KEY ("id"),
            CONSTRAINT "UQ_positions_name" UNIQUE ("name")
        )`);

        await queryRunner.query(`CREATE TABLE "positions_items" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "type" "public"."positions_items_type_enum" NOT NULL,
            "content" text NOT NULL,
            "position_id" uuid NOT NULL,
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "PK_positions_items_id" PRIMARY KEY ("id")
        )`);

        await queryRunner.query(`ALTER TABLE "positions_base" ADD CONSTRAINT "FK_positions_previous" FOREIGN KEY ("previous_position_id") REFERENCES "positions_base"("id") ON DELETE SET NULL`);
        await queryRunner.query(`ALTER TABLE "positions_base" ADD CONSTRAINT "FK_positions_next" FOREIGN KEY ("next_position_id") REFERENCES "positions_base"("id") ON DELETE SET NULL`);
        await queryRunner.query(`ALTER TABLE "positions_base" ADD CONSTRAINT "FK_positions_org_unit" FOREIGN KEY ("organizational_unit_id") REFERENCES "organizational_units_base"("id") ON DELETE SET NULL`);
        await queryRunner.query(`ALTER TABLE "positions_items" ADD CONSTRAINT "FK_positions_items_position" FOREIGN KEY ("position_id") REFERENCES "positions_base"("id") ON DELETE CASCADE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }
}
