import { MigrationInterface, QueryRunner } from "typeorm";

export class AddHeaderFooterToTemplate1768932214069 implements MigrationInterface {
    name = 'AddHeaderFooterToTemplate1768932214069'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // No-op: Logica movida para modules/email/migrations/Baseline
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }

}
