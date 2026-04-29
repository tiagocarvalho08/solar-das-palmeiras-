import { MigrationInterface, QueryRunner } from "typeorm";

export class RemoveStartEndMessagesColumns1713124100000 implements MigrationInterface {
    name = 'RemoveStartEndMessagesColumns1713124100000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "dumont_step" DROP COLUMN "start_message"`);
        await queryRunner.query(`ALTER TABLE "dumont_step" DROP COLUMN "end_message"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "dumont_step" ADD "end_message" text`);
        await queryRunner.query(`ALTER TABLE "dumont_step" ADD "start_message" text`);
    }
}
