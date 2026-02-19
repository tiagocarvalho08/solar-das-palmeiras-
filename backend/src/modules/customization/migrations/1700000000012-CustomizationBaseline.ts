import { MigrationInterface, QueryRunner } from "typeorm";

export class CustomizationBaseline1700000000012 implements MigrationInterface {
    name = 'CustomizationBaseline1700000000012'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Limpeza CASCADE para subida limpa
        await queryRunner.query(`DROP TABLE IF EXISTS "menu_item" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "settings" CASCADE`);

        // 1. Create Settings table with ALL columns
        await queryRunner.query(`CREATE TABLE "settings" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "title" character varying NOT NULL DEFAULT 'Platform', 
            "primaryColor" character varying NOT NULL DEFAULT '#2563eb', 
            "inputBackgroundColor" character varying DEFAULT '#ffffff', 
            "tertiaryColor" character varying DEFAULT '#10b981', 
            "secondaryColor" character varying DEFAULT '#ffffff', 
            "titleFontFamily" character varying NOT NULL DEFAULT 'Inter', 
            "titleFontSize" character varying NOT NULL DEFAULT '1.5rem', 
            "subtitleFontFamily" character varying NOT NULL DEFAULT 'Inter', 
            "subtitleFontSize" character varying NOT NULL DEFAULT '1rem', 
            "generalFontFamily" character varying NOT NULL DEFAULT 'Inter', 
            "generalFontSize" character varying NOT NULL DEFAULT '1rem', 
            "mainTextColor" character varying NOT NULL DEFAULT '#111827', 
            "secondaryTextColor" character varying DEFAULT '#6b7280', 
            "backgroundColor" character varying DEFAULT '#1f2937',
            "sectionTextColor" character varying DEFAULT '#ffffff',
            "sectionHeaderColor" character varying DEFAULT '#2563eb',
            "allowedApiTestEnvironments" text,
            "logoUrl" character varying, 
            CONSTRAINT "PK_settings_id" PRIMARY KEY ("id")
        )`);

        // 2. Create MenuItem table
        await queryRunner.query(`CREATE TABLE "menu_item" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "label" character varying NOT NULL, 
            "path" character varying NOT NULL, 
            "icon" character varying NOT NULL, 
            "order" integer NOT NULL DEFAULT '0', 
            "settingsId" uuid, 
            CONSTRAINT "PK_menu_item_id" PRIMARY KEY ("id"),
            CONSTRAINT "FK_menu_item_settings" FOREIGN KEY ("settingsId") REFERENCES "settings"("id") ON DELETE CASCADE
        )`);

        // 3. Seed Default Settings & Menus
        const settingsId = '24f91fab-73c8-4cb8-8e19-2581911dc9b7';
        await queryRunner.query(`
            INSERT INTO "settings" ("id", "title", "primaryColor", "inputBackgroundColor", "tertiaryColor", "secondaryColor", "titleFontFamily", "titleFontSize", "subtitleFontFamily", "subtitleFontSize", "generalFontFamily", "generalFontSize", "mainTextColor", "secondaryTextColor", "backgroundColor", "sectionTextColor", "sectionHeaderColor")
            VALUES
            ('${settingsId}', 'Eixo Tecnologia', '#2563eb', '#ffffff', '#10b981', '#ffffff', 'Inter', '1.5rem', 'Inter', '1rem', 'Inter', '1rem', '#111827', '#6b7280', '#1f2937', '#ffffff', '#2563eb');
        `);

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
    }
}
