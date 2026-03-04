import { MigrationInterface, QueryRunner } from "typeorm";

export class AddReferenceDateToGoalImport1768932230000 implements MigrationInterface {
    name = 'AddReferenceDateToGoalImport1768932230000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "campaigns_goal_imports" ADD COLUMN IF NOT EXISTS "reference_date" TIMESTAMP`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "campaigns_goal_imports" DROP COLUMN "reference_date"`);
    }
}
