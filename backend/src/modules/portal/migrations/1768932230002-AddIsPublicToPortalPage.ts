import { MigrationInterface, QueryRunner } from "typeorm";

export class AddIsPublicToPortalPage1768932230002 implements MigrationInterface {
    name = 'AddIsPublicToPortalPage1768932230002'

    async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "pages_portal_" ADD "is_public" boolean NOT NULL DEFAULT false`);
    }

    async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "pages_portal_" DROP COLUMN "is_public"`);
    }
}
