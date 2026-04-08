import { MigrationInterface, QueryRunner } from "typeorm";

export class AddMenuItemToBlog1773370000000 implements MigrationInterface {
    name = 'AddMenuItemToBlog1773370000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "blog_posts" ADD "menu_item" character varying(100)`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "blog_posts" DROP COLUMN "menu_item"`);
    }
}
