import { MigrationInterface, QueryRunner } from "typeorm";

export class Baseline1767644643533 implements MigrationInterface {
    name = 'Baseline1767644643533'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "settings_definition" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "module_key" character varying NOT NULL, "setting_key" character varying NOT NULL, "type" character varying NOT NULL, "label_i18n_key" character varying NOT NULL, "description_i18n_key" character varying, "default_value" character varying, "scope" character varying NOT NULL DEFAULT 'USER', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_5cc6d75078cb0266ef42847a093" UNIQUE ("module_key", "setting_key"), CONSTRAINT "PK_771e88f9832496946e87568a3b2" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "configuration_value" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "user_id" uuid, "module_key" character varying NOT NULL, "setting_key" character varying NOT NULL, "type" character varying NOT NULL, "value" character varying NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "UQ_ecf3b22ce3998c0fbebb450901c" UNIQUE ("user_id", "module_key", "setting_key"), CONSTRAINT "PK_298d93ef49c0c1535ad1f04dfbf" PRIMARY KEY ("id"))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "configuration_value"`);
        await queryRunner.query(`DROP TABLE "settings_definition"`);
    }

}
