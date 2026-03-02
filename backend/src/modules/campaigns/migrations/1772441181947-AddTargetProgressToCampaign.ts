import { MigrationInterface, QueryRunner } from "typeorm";

export class AddTargetProgressToCampaign1772441181947 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "campaigns_campaigns" ADD "target_progress" integer NOT NULL DEFAULT 0`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "campaigns_campaigns" DROP COLUMN "target_progress"`);
    }

}
