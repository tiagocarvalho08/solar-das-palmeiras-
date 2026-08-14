import { MigrationInterface, QueryRunner } from "typeorm";

export class EmailLogsAddResendProviderEmailId1781163900208 implements MigrationInterface {
    name = 'EmailLogsAddResendProviderEmailId1781163900208'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "email_logs" ADD "provider_email_id" character varying`);
        await queryRunner.query(`ALTER TABLE "email_logs" ADD "updated_at" TIMESTAMP NOT NULL DEFAULT now()`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "email_logs" DROP COLUMN "updated_at"`);
        await queryRunner.query(`ALTER TABLE "email_logs" DROP COLUMN "provider_email_id"`);
    }
}
