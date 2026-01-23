import { MigrationInterface, QueryRunner } from "typeorm";

export class AddEndDateToPermission1769131547092 implements MigrationInterface {
    name = 'AddEndDateToPermission1769131547092'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "permissions" ADD "end_date" TIMESTAMP`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "permissions" DROP COLUMN "end_date"`);
    }

}
