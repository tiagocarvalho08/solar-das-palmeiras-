import { MigrationInterface, QueryRunner } from "typeorm";

export class ExpandBlog1773360000000 implements MigrationInterface {
    name = 'ExpandBlog1773360000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add columns to blog_posts
        await queryRunner.query(`ALTER TABLE "blog_posts" ADD "is_featured" boolean NOT NULL DEFAULT false`);
        await queryRunner.query(`ALTER TABLE "blog_posts" ADD "cover_image" text`);

        // Create blog_settings table
        await queryRunner.query(`CREATE TABLE "blog_settings" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "title" character varying NOT NULL DEFAULT 'Nosso Blog',
            "subtitle" text,
            "footer_text" text,
            "layout" character varying NOT NULL DEFAULT 'simple',
            "h1_font" character varying NOT NULL DEFAULT 'Inter',
            "h1_color" character varying NOT NULL DEFAULT '#111827',
            "h2_font" character varying NOT NULL DEFAULT 'Inter',
            "h2_color" character varying NOT NULL DEFAULT '#1f2937',
            "h3_font" character varying NOT NULL DEFAULT 'Inter',
            "h3_color" character varying NOT NULL DEFAULT '#374151',
            "bg_color" character varying NOT NULL DEFAULT '#f9fafb',
            "hero_bg_color" character varying NOT NULL DEFAULT '#ffffff',
            "footer_bg_color" character varying NOT NULL DEFAULT '#ffffff',
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "PK_blog_settings_id" PRIMARY KEY ("id")
        )`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "blog_settings"`);
        await queryRunner.query(`ALTER TABLE "blog_posts" DROP COLUMN "cover_image"`);
        await queryRunner.query(`ALTER TABLE "blog_posts" DROP COLUMN "is_featured"`);
    }
}
