import { MigrationInterface, QueryRunner } from "typeorm";

export class AddIsDeletedToWorkflow1713123900000 implements MigrationInterface {
    name = 'AddIsDeletedToWorkflow1713123900000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "dumont_workflow" ADD "is_deleted" boolean NOT NULL DEFAULT false`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "dumont_workflow" DROP COLUMN "is_deleted"`);
    }
}
