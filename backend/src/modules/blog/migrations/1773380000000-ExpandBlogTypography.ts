import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class ExpandBlogTypography1773380000000 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.addColumns("blog_settings", [
            new TableColumn({
                name: "h1_size",
                type: "varchar",
                isNullable: true,
                default: "'3rem'"
            }),
            new TableColumn({
                name: "h2_size",
                type: "varchar",
                isNullable: true,
                default: "'2rem'"
            }),
            new TableColumn({
                name: "h3_size",
                type: "varchar",
                isNullable: true,
                default: "'1.5rem'"
            }),
            new TableColumn({
                name: "text_font",
                type: "varchar",
                isNullable: true,
                default: "'Inter'"
            }),
            new TableColumn({
                name: "text_size",
                type: "varchar",
                isNullable: true,
                default: "'1.125rem'"
            }),
            new TableColumn({
                name: "text_color",
                type: "varchar",
                isNullable: true,
                default: "'#4b5563'"
            })
        ]);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropColumn("blog_settings", "h1_size");
        await queryRunner.dropColumn("blog_settings", "h2_size");
        await queryRunner.dropColumn("blog_settings", "h3_size");
        await queryRunner.dropColumn("blog_settings", "text_font");
        await queryRunner.dropColumn("blog_settings", "text_size");
        await queryRunner.dropColumn("blog_settings", "text_color");
    }

}
