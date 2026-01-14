import { MigrationInterface, QueryRunner } from "typeorm";

export class AddPermissionsMenuItem1767982540338 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        const settingsId = '24f91fab-73c8-4cb8-8e19-2581911dc9b7';

        await queryRunner.query(`
            INSERT INTO "menu_item" ("id", "label", "path", "icon", "order", "settingsId") VALUES
            (uuid_generate_v4(), 'Permissões', '/permissions', 'ShieldCheck', 185, '${settingsId}');
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DELETE FROM "menu_item" WHERE "label" = 'Permissões' AND "path" = '/permissions'`);
    }

}
