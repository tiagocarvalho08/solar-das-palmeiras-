import { MigrationInterface, QueryRunner } from "typeorm";

export class AddSwaggerUrlToModuleApi1767876560893 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // No-op: Logica movida para SyncModulesSchema
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }
}
