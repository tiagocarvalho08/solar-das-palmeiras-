import { MigrationInterface, QueryRunner } from "typeorm";

export class AddManagerRelations1767726952239 implements MigrationInterface {
    name = 'AddManagerRelations1767726952239'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "organizational_unit_manager_history" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "organizational_unit_id" uuid NOT NULL, "manager_id" uuid NOT NULL, "start_date" TIMESTAMP NOT NULL, "end_date" TIMESTAMP, CONSTRAINT "PK_48f7db526d36e17febca55dad1a" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "organizational_units" ADD "manager_id" uuid`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "organizational_unit_id"`);
        await queryRunner.query(`ALTER TABLE "users" ADD "organizational_unit_id" uuid`);
        await queryRunner.query(`ALTER TABLE "organizational_unit_manager_history" ADD CONSTRAINT "FK_10b141b53eb90b1ee7b0cab06aa" FOREIGN KEY ("organizational_unit_id") REFERENCES "organizational_units"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "organizational_unit_manager_history" ADD CONSTRAINT "FK_38df845befe2e5610f2005d8ff2" FOREIGN KEY ("manager_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "organizational_units" ADD CONSTRAINT "FK_e2f5cbe464f58a8b506d5cdd7cd" FOREIGN KEY ("manager_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "users" ADD CONSTRAINT "FK_3ccd41aa5096a12523add756d72" FOREIGN KEY ("organizational_unit_id") REFERENCES "organizational_units"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "FK_3ccd41aa5096a12523add756d72"`);
        await queryRunner.query(`ALTER TABLE "organizational_units" DROP CONSTRAINT "FK_e2f5cbe464f58a8b506d5cdd7cd"`);
        await queryRunner.query(`ALTER TABLE "organizational_unit_manager_history" DROP CONSTRAINT "FK_38df845befe2e5610f2005d8ff2"`);
        await queryRunner.query(`ALTER TABLE "organizational_unit_manager_history" DROP CONSTRAINT "FK_10b141b53eb90b1ee7b0cab06aa"`);
        await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "organizational_unit_id"`);
        await queryRunner.query(`ALTER TABLE "users" ADD "organizational_unit_id" character varying NOT NULL`);
        await queryRunner.query(`ALTER TABLE "organizational_units" DROP COLUMN "manager_id"`);
        await queryRunner.query(`DROP TABLE "organizational_unit_manager_history"`);
    }

}
