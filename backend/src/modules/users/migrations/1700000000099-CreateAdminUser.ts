import { MigrationInterface, QueryRunner } from "typeorm";
import * as bcrypt from 'bcryptjs';

export class CreateAdminUser1700000000099 implements MigrationInterface {
    name = 'CreateAdminUser1700000000099'

    public async up(queryRunner: QueryRunner): Promise<void> {
        const passwordHash = await bcrypt.hash('admin123', 10);

        // Tenta pegar a primeira UO criada para associar o admin
        const orgUnits = await queryRunner.query(`SELECT id FROM "organizational_units_base" LIMIT 1`);
        const orgUnitId = orgUnits.length > 0 ? orgUnits[0].id : null;

        await queryRunner.query(`
            INSERT INTO "users_users" (
                "id", "full_name", "username", "password_hash", "status", "corporate_email", "organizational_unit_id", "email_verified"
            ) VALUES (
                uuid_generate_v4(), 'System Administrator', 'admin', '${passwordHash}', 'ACTIVE', 'admin@system.com', ${orgUnitId ? `'${orgUnitId}'` : 'NULL'}, true
            ) ON CONFLICT ("username") DO NOTHING
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DELETE FROM "users_users" WHERE "username" = 'admin'`);
    }
}
