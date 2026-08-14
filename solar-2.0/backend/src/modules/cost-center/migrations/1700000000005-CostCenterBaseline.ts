import { MigrationInterface, QueryRunner } from "typeorm";

export class CostCenterBaseline1700000000005 implements MigrationInterface {
    name = 'CostCenterBaseline1700000000005'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Limpeza CASCADE para subida limpa
        await queryRunner.query(`DROP TABLE IF EXISTS "cost_centers_base" CASCADE`);

        await queryRunner.query(`CREATE TABLE "cost_centers_base" (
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

        await queryRunner.query(`CREATE INDEX "IDX_cost_centers_code" ON "cost_centers_base" ("code")`);
        await queryRunner.query(`CREATE INDEX "IDX_cost_centers_name" ON "cost_centers_base" ("name")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }
}
