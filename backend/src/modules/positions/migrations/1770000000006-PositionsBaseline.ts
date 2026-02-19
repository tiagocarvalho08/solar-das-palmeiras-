import { MigrationInterface, QueryRunner } from "typeorm";

export class PositionsBaseline1770000000006 implements MigrationInterface {
    name = 'PositionsBaseline1770000000006'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // 1. Rename existing tables if they exist
        const tablesToRename = [
            { old: 'positions', new: 'positions_base' },
            { old: 'position_items', new: 'positions_items' }
        ];

        for (const table of tablesToRename) {
            const check = await queryRunner.query(`SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = '${table.old}')`);
            if (check[0].exists) {
                const checkNew = await queryRunner.query(`SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = '${table.new}')`);
                if (!checkNew[0].exists) {
                    await queryRunner.query(`ALTER TABLE "${table.old}" RENAME TO "${table.new}"`);
                }
            }
        }

        // 2. Enum types if they don't exist
        await queryRunner.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'positions_base_status_enum') THEN CREATE TYPE "public"."positions_base_status_enum" AS ENUM('ACTIVE', 'INACTIVE'); END IF; END $$;`);
        await queryRunner.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'positions_items_type_enum') THEN CREATE TYPE "public"."positions_items_type_enum" AS ENUM('RESPONSIBILITY', 'TECH_SKILL', 'BEHAVIOR_SKILL', 'MANDATORY_REQ', 'DESIRABLE_REQ'); END IF; END $$;`);

        // 3. Ensure positions_base has correct structure
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "positions_base" (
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

        // 4. Ensure positions_items has correct structure
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "positions_items" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "type" "public"."positions_items_type_enum" NOT NULL,
            "content" text NOT NULL,
            "position_id" uuid NOT NULL,
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "PK_positions_items_id" PRIMARY KEY ("id")
        )`);

        // 5. Add Foreign Keys (best effort)
        const fkConfigs = [
            { table: 'positions_base', name: 'FK_positions_previous', column: 'previous_position_id', ref: 'positions_base' },
            { table: 'positions_base', name: 'FK_positions_next', column: 'next_position_id', ref: 'positions_base' },
            { table: 'positions_base', name: 'FK_positions_org_unit', column: 'organizational_unit_id', ref: 'organizational_units_base' },
            { table: 'positions_items', name: 'FK_positions_items_position', column: 'position_id', ref: 'positions_base' }
        ];

        for (const fk of fkConfigs) {
            const check = await queryRunner.query(`
                SELECT EXISTS (
                    SELECT 1 FROM information_schema.table_constraints 
                    WHERE constraint_name = '${fk.name}' 
                    AND table_name = '${fk.table}'
                )
            `);
            if (!check[0].exists) {
                const targetCheck = await queryRunner.query(`SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = '${fk.ref}')`);
                if (targetCheck[0].exists) {
                    await queryRunner.query(`ALTER TABLE "${fk.table}" ADD CONSTRAINT "${fk.name}" FOREIGN KEY ("${fk.column}") REFERENCES "${fk.ref}"("id") ON DELETE CASCADE`);
                }
            }
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }
}
