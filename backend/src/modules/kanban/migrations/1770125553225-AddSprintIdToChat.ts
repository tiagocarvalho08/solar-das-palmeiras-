import { MigrationInterface, QueryRunner } from "typeorm";

export class AddSprintIdToChat1770125553225 implements MigrationInterface {
    name = 'AddSprintIdToChat1770125553225'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // No-op: Logica movida para modules/kanban/migrations/SyncKanbanSchema
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }

}
