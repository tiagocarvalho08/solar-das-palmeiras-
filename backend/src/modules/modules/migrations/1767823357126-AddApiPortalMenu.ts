import { MigrationInterface, QueryRunner } from "typeorm";

export class AddApiPortalMenu1767823357126 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        const settingsId = '24f91fab-73c8-4cb8-8e19-2581911dc9b7';

        // Add "Portal de APIs" to the menu
        await queryRunner.query(`
            INSERT INTO "menu_item" ("id", "label", "path", "icon", "order", "settingsId")
            VALUES (uuid_generate_v4(), 'Portal de APIs', '/apis', 'ExternalLink', 150, '${settingsId}');
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DELETE FROM "menu_item" WHERE "path" = '/apis'`);
    }

}
