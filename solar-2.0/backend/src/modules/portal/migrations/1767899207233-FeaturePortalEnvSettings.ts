import { MigrationInterface, QueryRunner } from "typeorm";

export class FeaturePortalEnvSettings1767899207233 implements MigrationInterface {
    name = 'FeaturePortalEnvSettings1767899207233'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // No-op: Logica movida para modules/modules/migrations/SyncModulesSchema
        // e modules/customization/migrations/AddBackgroundAndSectionTextColor (allowedApiTestEnvironments)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }

}
