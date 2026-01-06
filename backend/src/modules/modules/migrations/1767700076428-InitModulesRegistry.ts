import { MigrationInterface, QueryRunner } from "typeorm";

export class InitModulesRegistry1767700076428 implements MigrationInterface {
    name = 'InitModulesRegistry1767700076428'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "modules" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "key" character varying NOT NULL, "name" character varying NOT NULL, "description" text, "version" character varying NOT NULL DEFAULT '1.0.0', "menuItems" jsonb, "dependencies" jsonb, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_a57f2b3bd9ebb022212e634f601" UNIQUE ("key"), CONSTRAINT "PK_7dbefd488bd96c5bf31f0ce0c95" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "configuration_value" ADD "module_id" uuid`);
        await queryRunner.query(`ALTER TABLE "configuration_value" ADD CONSTRAINT "FK_8f6a35f334be3c45a63b23ea77d" FOREIGN KEY ("module_id") REFERENCES "modules"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "configuration_value" DROP CONSTRAINT "FK_8f6a35f334be3c45a63b23ea77d"`);
        await queryRunner.query(`ALTER TABLE "configuration_value" DROP COLUMN "module_id"`);
        await queryRunner.query(`DROP TABLE "modules"`);
    }

}
