import { MigrationInterface, QueryRunner } from "typeorm";

export class Baseline1767646994381 implements MigrationInterface {
    name = 'Baseline1767646994381'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "organizational_units" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "code" character varying(20) NOT NULL, "name" character varying(255) NOT NULL, "acronym" character varying(20) NOT NULL, "description" character varying(1000), "start_date" date NOT NULL, "end_date" date, "cost_center_id" uuid NOT NULL, "parent_id" uuid, CONSTRAINT "UQ_1f9f5e0a2aaee53add2932c700d" UNIQUE ("code"), CONSTRAINT "PK_d818d009beb8256752e477fe4c7" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_1f9f5e0a2aaee53add2932c700" ON "organizational_units" ("code") `);
        await queryRunner.query(`CREATE INDEX "IDX_4b93bf856fbf0717aa24b1076f" ON "organizational_units" ("name") `);
        await queryRunner.query(`CREATE INDEX "IDX_1c841c78fe0616a9a35b125580" ON "organizational_units" ("acronym") `);
        await queryRunner.query(`CREATE TABLE "organizational_unit_addresses" ("organizational_unit_id" uuid NOT NULL, "address_id" uuid NOT NULL, CONSTRAINT "PK_fec029fbce14a8b3531be5ef250" PRIMARY KEY ("organizational_unit_id", "address_id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_6b1b49dc2f1b9edb2fa53dbc75" ON "organizational_unit_addresses" ("organizational_unit_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_e520689b359ae80137aa3512ef" ON "organizational_unit_addresses" ("address_id") `);
        await queryRunner.query(`ALTER TABLE "organizational_units" ADD CONSTRAINT "FK_78e6d157b6ec82f9f237433dde4" FOREIGN KEY ("cost_center_id") REFERENCES "cost_centers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "organizational_units" ADD CONSTRAINT "FK_10fdfd80d39690289d9b9b9d08f" FOREIGN KEY ("parent_id") REFERENCES "organizational_units"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "organizational_unit_addresses" ADD CONSTRAINT "FK_6b1b49dc2f1b9edb2fa53dbc75c" FOREIGN KEY ("organizational_unit_id") REFERENCES "organizational_units"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "organizational_unit_addresses" ADD CONSTRAINT "FK_e520689b359ae80137aa3512efa" FOREIGN KEY ("address_id") REFERENCES "addresses"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "organizational_unit_addresses" DROP CONSTRAINT "FK_e520689b359ae80137aa3512efa"`);
        await queryRunner.query(`ALTER TABLE "organizational_unit_addresses" DROP CONSTRAINT "FK_6b1b49dc2f1b9edb2fa53dbc75c"`);
        await queryRunner.query(`ALTER TABLE "organizational_units" DROP CONSTRAINT "FK_10fdfd80d39690289d9b9b9d08f"`);
        await queryRunner.query(`ALTER TABLE "organizational_units" DROP CONSTRAINT "FK_78e6d157b6ec82f9f237433dde4"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_e520689b359ae80137aa3512ef"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_6b1b49dc2f1b9edb2fa53dbc75"`);
        await queryRunner.query(`DROP TABLE "organizational_unit_addresses"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_1c841c78fe0616a9a35b125580"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_4b93bf856fbf0717aa24b1076f"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_1f9f5e0a2aaee53add2932c700"`);
        await queryRunner.query(`DROP TABLE "organizational_units"`);
    }

}
