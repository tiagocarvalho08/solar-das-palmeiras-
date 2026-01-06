import { MigrationInterface, QueryRunner } from "typeorm";

export class Baseline1767646721935 implements MigrationInterface {
    name = 'Baseline1767646721935'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "cost_centers" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "code" character varying(20) NOT NULL, "name" character varying(150) NOT NULL, "description" character varying(500), "is_active" boolean NOT NULL DEFAULT true, CONSTRAINT "PK_e70f55c677c255c1f81f0ed1ccb" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_65430a1f13f0bd89fb21140137" ON "cost_centers" ("code") `);
        await queryRunner.query(`CREATE INDEX "IDX_009228ca97088009ba27ede240" ON "cost_centers" ("name") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."IDX_009228ca97088009ba27ede240"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_65430a1f13f0bd89fb21140137"`);
        await queryRunner.query(`DROP TABLE "cost_centers"`);
    }

}
