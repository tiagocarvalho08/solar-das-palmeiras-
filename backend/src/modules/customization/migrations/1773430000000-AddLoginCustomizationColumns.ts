import { MigrationInterface, QueryRunner } from "typeorm";

export class AddLoginCustomizationColumns1773430000000 implements MigrationInterface {
    name = 'AddLoginCustomizationColumns1773430000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "settings" ADD "loginPageVersion" character varying NOT NULL DEFAULT 'V1'`);
        await queryRunner.query(`ALTER TABLE "settings" ADD "loginImagesDir" character varying`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "settings" DROP COLUMN "loginImagesDir"`);
        await queryRunner.query(`ALTER TABLE "settings" DROP COLUMN "loginPageVersion"`);
    }

}
