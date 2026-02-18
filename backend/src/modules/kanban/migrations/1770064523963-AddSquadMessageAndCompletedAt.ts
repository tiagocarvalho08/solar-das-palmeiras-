import { MigrationInterface, QueryRunner } from "typeorm";

export class AddSquadMessageAndCompletedAt1770064523963 implements MigrationInterface {
    name = 'AddSquadMessageAndCompletedAt1770064523963'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // No-op: Logica movida para SyncKanbanSchema
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }

}
