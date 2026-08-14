import { MigrationInterface, QueryRunner } from "typeorm";

export class AddPasswordChangeTokenColumns1772180000000 implements MigrationInterface {
    name = 'AddPasswordChangeTokenColumns1772180000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users_users" ADD "password_change_token" character varying`);
        await queryRunner.query(`ALTER TABLE "users_users" ADD "password_change_token_expires" TIMESTAMP`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "users_users" DROP COLUMN "password_change_token_expires"`);
        await queryRunner.query(`ALTER TABLE "users_users" DROP COLUMN "password_change_token"`);
    }
}
