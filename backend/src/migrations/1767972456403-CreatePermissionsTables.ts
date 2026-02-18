import { MigrationInterface, QueryRunner } from "typeorm";

export class CreatePermissionsTables1767972456403 implements MigrationInterface {
    name = 'CreatePermissionsTables1767972456403'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // No-op: Logica movida para modules/permissions/migrations/Baseline
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }

}
