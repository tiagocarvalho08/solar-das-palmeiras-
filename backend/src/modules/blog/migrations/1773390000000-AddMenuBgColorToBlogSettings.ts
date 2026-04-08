import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class AddMenuBgColorToBlogSettings1773390000000 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.addColumn("blog_settings", new TableColumn({
            name: "menu_bg_color",
            type: "varchar",
            isNullable: true,
            default: "'#ffffff'"
        }));
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropColumn("blog_settings", "menu_bg_color");
    }

}
