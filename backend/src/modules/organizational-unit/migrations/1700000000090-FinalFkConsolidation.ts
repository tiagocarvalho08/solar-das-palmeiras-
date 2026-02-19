import { MigrationInterface, QueryRunner } from "typeorm";

export class FinalFkConsolidation1700000000090 implements MigrationInterface {
    name = 'FinalFkConsolidation1700000000090'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // 1. Organizational Unit -> Manager User (Circular link)
        await queryRunner.query(`ALTER TABLE "organizational_units_base" ADD CONSTRAINT "FK_org_units_manager" FOREIGN KEY ("manager_id") REFERENCES "users_users"("id") ON DELETE SET NULL`);

        // 2. Organizational Unit History -> Manager User
        await queryRunner.query(`ALTER TABLE "organizational_units_manager_histories" ADD CONSTRAINT "FK_org_units_history_manager" FOREIGN KEY ("manager_id") REFERENCES "users_users"("id") ON DELETE CASCADE`);

        // 3. User -> Manager User (Self-referencing link já estava no UsersBaseline, mas garantindo aqui se houver dúvida)
        // (Já incluído no UsersBaseline1700000000008, então pulamos aqui para evitar duplicidade)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "organizational_units_base" DROP CONSTRAINT IF EXISTS "FK_org_units_manager"`);
        await queryRunner.query(`ALTER TABLE "organizational_units_manager_histories" DROP CONSTRAINT IF EXISTS "FK_org_units_history_manager"`);
    }
}
