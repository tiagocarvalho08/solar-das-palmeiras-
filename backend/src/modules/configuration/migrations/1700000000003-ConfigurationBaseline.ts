import { MigrationInterface, QueryRunner } from "typeorm";

export class ConfigurationBaseline1700000000003 implements MigrationInterface {
    name = 'ConfigurationBaseline1700000000003'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Limpeza CASCADE para subida limpa
        await queryRunner.query(`DROP TABLE IF EXISTS "configuration_values" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "configuration_settings_definitions" CASCADE`);

        await queryRunner.query(`CREATE TABLE "configuration_settings_definitions" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "module_key" character varying NOT NULL,
            "setting_key" character varying NOT NULL,
            "type" character varying NOT NULL,
            "label_i18n_key" character varying NOT NULL,
            "description_i18n_key" character varying,
            "default_value" character varying,
            "scope" character varying NOT NULL DEFAULT 'USER',
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "UQ_config_settings_key" UNIQUE ("module_key", "setting_key"),
            CONSTRAINT "PK_config_settings_id" PRIMARY KEY ("id")
        )`);

        await queryRunner.query(`CREATE TABLE "configuration_values" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "user_id" uuid,
            "module_key" character varying NOT NULL,
            "module_id" uuid,
            "setting_key" character varying NOT NULL,
            "type" character varying NOT NULL,
            "value" character varying NOT NULL,
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "UQ_config_values_key" UNIQUE ("user_id", "module_key", "setting_key"),
            CONSTRAINT "PK_config_values_id" PRIMARY KEY ("id")
        )`);

        // A FK para modules pode ser criada aqui pois Modules (1700...000) já existe
        await queryRunner.query(`ALTER TABLE "configuration_values" ADD CONSTRAINT "FK_config_values_module" FOREIGN KEY ("module_id") REFERENCES "modules_base_modules"("id") ON DELETE SET NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }
}
