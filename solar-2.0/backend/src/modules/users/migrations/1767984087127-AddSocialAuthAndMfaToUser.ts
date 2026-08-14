import { MigrationInterface, QueryRunner } from "typeorm";

export class AddSocialAuthAndMfaToUser1767984087127 implements MigrationInterface {
    name = 'AddSocialAuthAndMfaToUser1767984087127'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // No-op: Logica movida para modules/users/migrations/SyncUsersSchema
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }

}
