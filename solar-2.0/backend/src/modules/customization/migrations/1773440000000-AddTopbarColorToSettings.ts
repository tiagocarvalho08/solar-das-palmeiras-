import { MigrationInterface, QueryRunner } from "typeorm";

export class AddTopbarColorToSettings1773440000000 implements MigrationInterface {
    name = 'AddTopbarColorToSettings1773440000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "settings" ADD "topbarColor" character varying NOT NULL DEFAULT '#ffffff'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "settings" DROP COLUMN "topbarColor"`);
    }
}
