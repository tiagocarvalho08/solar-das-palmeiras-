import { MigrationInterface, QueryRunner } from "typeorm";

export class SeedDefaultMenu1767661397015 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        // 1. Ensure Settings exists
        const settingsId = '24f91fab-73c8-4cb8-8e19-2581911dc9b7';

        // Check if exists to avoid conflict locally if not empty
        const validation = await queryRunner.query(`SELECT id FROM "settings" WHERE "id" = '${settingsId}'`);

        if (validation.length === 0) {
            await queryRunner.query(`
                INSERT INTO "settings" ("id", "title", "primaryColor", "inputBackgroundColor", "tertiaryColor", "secondaryColor", "titleFontFamily", "titleFontSize", "subtitleFontFamily", "subtitleFontSize", "generalFontFamily", "generalFontSize", "mainTextColor", "secondaryTextColor", "logoUrl")
                VALUES
                ('${settingsId}', 'SquadForge Digital Plataform2', '#2563eb', '#ffffff', '#10b981', '#ffffff', 'Inter', '1.5rem', 'Inter', '1rem', 'Inter', '1rem', '#111827', '#6b7280', NULL);
            `);
        } else {
            // Optional: Update title to match if it exists
            await queryRunner.query(`UPDATE "settings" SET "title" = 'SquadForge Digital Plataform2' WHERE "id" = '${settingsId}'`);
        }

        // 2. Insert Menu Items (Clear existing for this settingsId first to ensure exact state)
        await queryRunner.query(`DELETE FROM "menu_item" WHERE "settingsId" = '${settingsId}'`);

        await queryRunner.query(`
            INSERT INTO "menu_item" ("id", "label", "path", "icon", "order", "settingsId") VALUES
            (uuid_generate_v4(), 'Dashboard', '/', 'ChartNoAxesCombined', 0, '${settingsId}'),
            (uuid_generate_v4(), 'Tasks', '/tasks', 'ClipboardList', 10, '${settingsId}'),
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
        const settingsId = '24f91fab-73c8-4cb8-8e19-2581911dc9b7';
        await queryRunner.query(`DELETE FROM "menu_item" WHERE "settingsId" = '${settingsId}'`);
        await queryRunner.query(`DELETE FROM "settings" WHERE "id" = '${settingsId}'`);
    }

}
