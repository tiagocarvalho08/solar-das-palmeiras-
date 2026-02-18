import { MigrationInterface, QueryRunner } from "typeorm";

export class AddPositionToUser1767755394706 implements MigrationInterface {
    name = 'AddPositionToUser1767755394706'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // No-op: Logica movida para SyncUsersSchema
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }

}
