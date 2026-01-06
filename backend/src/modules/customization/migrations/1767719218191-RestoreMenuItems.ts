import { MigrationInterface, QueryRunner } from "typeorm";

export class RestoreMenuItems1767719218191 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        const settingsId = '24f91fab-73c8-4cb8-8e19-2581911dc9b7';

        // Clear existing for this settingsId to ensure clean state
        await queryRunner.query(`DELETE FROM "menu_item" WHERE "settingsId" = '${settingsId}'`);

        // Re-insert correct items (excluding Dashboard and Tasks)
        await queryRunner.query(`
            INSERT INTO "menu_item" ("id", "label", "path", "icon", "order", "settingsId") VALUES
            (uuid_generate_v4(), 'DBEditor', '/db-editor', 'Database', 200, '${settingsId}'),
            (uuid_generate_v4(), 'Org. Units', '/organizational-units', 'Network', 80, '${settingsId}'),
            (uuid_generate_v4(), 'Centro de Custo', '/cost-centers', 'DollarSign', 70, '${settingsId}'),
            (uuid_generate_v4(), 'Endereços', '/address-master', 'MapPin', 40, '${settingsId}'),
            (uuid_generate_v4(), 'Configuration', '/configuration', 'Settings2', 195, '${settingsId}'),
            (uuid_generate_v4(), 'Enviar Notificação', '/notifications/send', 'MailPlus', 10, '${settingsId}'),
            (uuid_generate_v4(), 'Settings', '/settings', 'Settings', 190, '${settingsId}'),
            (uuid_generate_v4(), 'Auditoria', '/audit', 'PackageSearch', 20, '${settingsId}'),
            (uuid_generate_v4(), 'Usuários', '/admin/users', 'Users', 90, '${settingsId}');
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // No explicit down needed as this restores state.
    }

}
