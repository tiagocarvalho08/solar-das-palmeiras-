import { MigrationInterface, QueryRunner } from "typeorm";

export class AddPermissionsMenuItem1767982540338 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        // No-op: Logica de menu deve ser tratada no SeedDefaultMenu do modulo customization
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }

}
