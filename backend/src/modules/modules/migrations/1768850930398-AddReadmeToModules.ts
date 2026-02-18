import { MigrationInterface, QueryRunner } from "typeorm";

export class AddReadmeToModules1768850930398 implements MigrationInterface {
    name = 'AddReadmeToModules1768850930398'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Email tables logic moved to modules/email/migrations/Baseline
        const table = await queryRunner.getTable("modules");
        if (table && !table.findColumnByName("readme")) {
            await queryRunner.query(`ALTER TABLE "modules" ADD "readme" text`);
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "modules" DROP COLUMN "readme"`);
        await queryRunner.query(`DROP TABLE "email_blocklist"`);
        await queryRunner.query(`DROP TABLE "email_footers"`);
        await queryRunner.query(`DROP TABLE "email_headers"`);
        await queryRunner.query(`DROP TABLE "email_logs"`);
        await queryRunner.query(`DROP TABLE "email_templates"`);
    }

}
