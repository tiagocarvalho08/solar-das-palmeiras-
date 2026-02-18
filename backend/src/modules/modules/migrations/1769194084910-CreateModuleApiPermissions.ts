import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateModuleApiPermissions1769194084910 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // No-op: Logica movida para SyncModulesSchema
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }
}
