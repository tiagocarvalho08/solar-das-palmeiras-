import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdateDumontAccountsLimits1717278400000 implements MigrationInterface {
    name = 'UpdateDumontAccountsLimits1717278400000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "dumont_account" ADD COLUMN "start_date" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`);
        await queryRunner.query(`ALTER TABLE "dumont_account" ADD COLUMN "weekly_credits_limit" integer NOT NULL DEFAULT 0`);
        await queryRunner.query(`ALTER TABLE "dumont_account" ADD COLUMN "end_date" TIMESTAMP WITH TIME ZONE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "dumont_account" DROP COLUMN "end_date"`);
        await queryRunner.query(`ALTER TABLE "dumont_account" DROP COLUMN "weekly_credits_limit"`);
        await queryRunner.query(`ALTER TABLE "dumont_account" DROP COLUMN "start_date"`);
    }
}
