import { MigrationInterface, QueryRunner } from "typeorm";

export class CostCenterBaseline1770000000005 implements MigrationInterface {
    name = 'CostCenterBaseline1770000000005'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // 1. Rename existing table if it exists
        const check = await queryRunner.query(`SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'cost_centers')`);
        if (check[0].exists) {
            const checkNew = await queryRunner.query(`SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'cost_centers_base')`);
            if (!checkNew[0].exists) {
                await queryRunner.query(`ALTER TABLE "cost_centers" RENAME TO "cost_centers_base"`);
            }
        }

        // 2. Ensure cost_centers_base has correct structure
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "cost_centers_base" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "code" character varying(20) NOT NULL,
            "name" character varying(150) NOT NULL,
            "description" character varying(500),
            "is_active" boolean NOT NULL DEFAULT true,
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "PK_cost_centers_id" PRIMARY KEY ("id"),
            CONSTRAINT "UQ_cost_centers_code" UNIQUE ("code")
        )`);

        // 3. Ensure columns exist and have correct names (snake_case sync)
        const table = await queryRunner.getTable("cost_centers_base");
        if (table) {
            // Already handled by CREATE TABLE IF NOT EXISTS or RENAME
            // But let's check for specific column renames if necessary (none expected here based on entity)
        }

        // 4. Indices
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_cost_centers_code" ON "cost_centers_base" ("code")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_cost_centers_name" ON "cost_centers_base" ("name")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }
}
