import { MigrationInterface, QueryRunner } from "typeorm";

export class AddLastReadChatAt1770122246417 implements MigrationInterface {
    name = 'AddLastReadChatAt1770122246417'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // No-op: Logica movida para modules/kanban/migrations/SyncKanbanSchema
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }

}
