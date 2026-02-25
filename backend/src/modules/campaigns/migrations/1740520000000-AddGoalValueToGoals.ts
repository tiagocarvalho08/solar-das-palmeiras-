import { MigrationInterface, QueryRunner } from "typeorm";

export class AddGoalValueToGoals1740520000000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "campaigns_goals" ADD COLUMN "goal_value" varchar(100)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "campaigns_goals" DROP COLUMN "goal_value"`);
    }
}
