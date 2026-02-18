import { MigrationInterface, QueryRunner } from "typeorm";

export class AddCardTypesAndHierarchy1770174005953 implements MigrationInterface {
    name = 'AddCardTypesAndHierarchy1770174005953'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // No-op: Logica movida para SyncKanbanSchema
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }

}
