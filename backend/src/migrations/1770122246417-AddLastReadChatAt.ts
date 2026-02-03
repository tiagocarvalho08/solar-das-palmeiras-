import { MigrationInterface, QueryRunner } from "typeorm";

export class AddLastReadChatAt1770122246417 implements MigrationInterface {
    name = 'AddLastReadChatAt1770122246417'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "kanban_squad_members" ADD "last_read_chat_at" TIMESTAMP`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "kanban_squad_members" DROP COLUMN "last_read_chat_at"`);
    }

}
