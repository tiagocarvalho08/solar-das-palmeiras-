import { MigrationInterface, QueryRunner } from "typeorm";

export class OrganizationalUnitBaseline1770000000004 implements MigrationInterface {
    name = 'OrganizationalUnitBaseline1770000000004'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // 1. Rename existing tables if they exist
        const tablesToRename = [
            { old: 'organizational_units', new: 'organizational_units_base' },
            { old: 'organizational_unit_addresses', new: 'organizational_units_addresses' },
            { old: 'organizational_unit_manager_history', new: 'organizational_units_manager_histories' }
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

        // 2. Ensure organizational_units_base has correct structure
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "organizational_units_base" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "code" character varying(20) NOT NULL,
            "name" character varying(255) NOT NULL,
            "acronym" character varying(20) NOT NULL,
            "description" character varying(1000),
            "start_date" date NOT NULL,
            "end_date" date,
            "cost_center_id" uuid,
            "parent_id" uuid,
            "manager_id" uuid,
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "PK_organizational_units_id" PRIMARY KEY ("id"),
            CONSTRAINT "UQ_organizational_units_code" UNIQUE ("code")
        )`);

        // 3. Ensure organizational_units_addresses has correct structure
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "organizational_units_addresses" (
            "organizational_unit_id" uuid NOT NULL,
            "address_id" uuid NOT NULL,
            CONSTRAINT "PK_organizational_units_addresses" PRIMARY KEY ("organizational_unit_id", "address_id")
        )`);

        // 4. Ensure organizational_units_manager_histories has correct structure
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "organizational_units_manager_histories" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "organizational_unit_id" uuid NOT NULL,
            "manager_id" uuid NOT NULL,
            "start_date" TIMESTAMP NOT NULL,
            "end_date" TIMESTAMP,
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "PK_organizational_units_manager_histories_id" PRIMARY KEY ("id")
        )`);

        // 5. Indices
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_organizational_units_code" ON "organizational_units_base" ("code")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_organizational_units_name" ON "organizational_units_base" ("name")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_organizational_units_acronym" ON "organizational_units_base" ("acronym")`);

        // 6. Foreign Keys (best effort)
        const fkConfigs = [
            { table: 'organizational_units_base', name: 'FK_org_units_cost_center', column: 'cost_center_id', ref: 'cost_centers' },
            { table: 'organizational_units_base', name: 'FK_org_units_parent', column: 'parent_id', ref: 'organizational_units_base' },
            { table: 'organizational_units_base', name: 'FK_org_units_manager', column: 'manager_id', ref: 'users_users' },
            { table: 'organizational_units_addresses', name: 'FK_org_unit_addresses_unit', column: 'organizational_unit_id', ref: 'organizational_units_base' },
            { table: 'organizational_units_addresses', name: 'FK_org_unit_addresses_address', column: 'address_id', ref: 'addresses' },
            { table: 'organizational_units_manager_histories', name: 'FK_org_units_history_unit', column: 'organizational_unit_id', ref: 'organizational_units_base' },
            { table: 'organizational_units_manager_histories', name: 'FK_org_units_history_manager', column: 'manager_id', ref: 'users_users' }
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
