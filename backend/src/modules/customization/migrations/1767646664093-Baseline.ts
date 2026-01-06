import { MigrationInterface, QueryRunner } from "typeorm";

export class Baseline1767646664093 implements MigrationInterface {
    name = 'Baseline1767646664093'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "menu_item" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "label" character varying NOT NULL, "path" character varying NOT NULL, "icon" character varying NOT NULL, "order" integer NOT NULL DEFAULT '0', "settingsId" uuid, CONSTRAINT "PK_722c4de0accbbfafc77947a8556" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "settings" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "title" character varying NOT NULL DEFAULT 'Platform', "primaryColor" character varying NOT NULL DEFAULT '#2563eb', "inputBackgroundColor" character varying DEFAULT '#ffffff', "tertiaryColor" character varying DEFAULT '#10b981', "secondaryColor" character varying DEFAULT '#ffffff', "titleFontFamily" character varying NOT NULL DEFAULT 'Inter', "titleFontSize" character varying NOT NULL DEFAULT '1.5rem', "subtitleFontFamily" character varying NOT NULL DEFAULT 'Inter', "subtitleFontSize" character varying NOT NULL DEFAULT '1rem', "generalFontFamily" character varying NOT NULL DEFAULT 'Inter', "generalFontSize" character varying NOT NULL DEFAULT '1rem', "mainTextColor" character varying NOT NULL DEFAULT '#111827', "secondaryTextColor" character varying DEFAULT '#6b7280', "logoUrl" character varying, CONSTRAINT "PK_0669fe20e252eb692bf4d344975" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "menu_item" ADD CONSTRAINT "FK_f4a09fff593be7c34f5789ea67e" FOREIGN KEY ("settingsId") REFERENCES "settings"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "menu_item" DROP CONSTRAINT "FK_f4a09fff593be7c34f5789ea67e"`);
        await queryRunner.query(`DROP TABLE "settings"`);
        await queryRunner.query(`DROP TABLE "menu_item"`);
    }

}
