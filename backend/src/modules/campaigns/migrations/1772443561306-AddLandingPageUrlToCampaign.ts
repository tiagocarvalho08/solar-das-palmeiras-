import { MigrationInterface, QueryRunner } from "typeorm";

export class AddLandingPageUrlToCampaign1772443561306 implements MigrationInterface {
    name = 'AddLandingPageUrlToCampaign1772443561306'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "campaigns_campaigns" ADD "landing_page_url" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "campaigns_campaigns" DROP COLUMN "landing_page_url"`);
    }
}
