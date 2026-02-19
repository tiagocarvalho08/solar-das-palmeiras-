import { MigrationInterface, QueryRunner } from "typeorm";

export class ConfigurationBaseline1770000000002 implements MigrationInterface {
    name = 'ConfigurationBaseline1770000000002'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // 1. Rename existing tables if they exist
        const tablesToRename = [
            { old: 'settings_definition', new: 'configuration_settings_definitions' },
            { old: 'configuration_value', new: 'configuration_values' }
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

        // 2. Ensure configuration_settings_definitions has correct structure
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "configuration_settings_definitions" (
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

        // 3. Ensure configuration_values has correct structure
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "configuration_values" (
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

        // Add foreign key to modules if it doesn't exist
        const fkCheck = await queryRunner.query(`
            SELECT EXISTS (
                SELECT 1 FROM information_schema.table_constraints 
                WHERE constraint_name = 'FK_config_values_module' 
                AND table_name = 'configuration_values'
            )
        `);
        if (!fkCheck[0].exists) {
            // Check if modules table exists (might be renamed already)
            const modulesTableCheck = await queryRunner.query(`SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'modules_base_modules')`);
            const targetTable = modulesTableCheck[0].exists ? 'modules_base_modules' : 'modules';

            await queryRunner.query(`ALTER TABLE "configuration_values" ADD CONSTRAINT "FK_config_values_module" FOREIGN KEY ("module_id") REFERENCES "${targetTable}"("id") ON DELETE SET NULL`);
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }
}
