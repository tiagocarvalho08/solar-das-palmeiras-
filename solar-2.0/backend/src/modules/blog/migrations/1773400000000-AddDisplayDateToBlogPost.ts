import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class AddDisplayDateToBlogPost1773400000000 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.addColumn("blog_posts", new TableColumn({
            name: "display_date",
            type: "timestamp",
            isNullable: true
        }));
        
        // Populate existing posts with published_at if null
        await queryRunner.query(`UPDATE blog_posts SET display_date = published_at WHERE display_date IS NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropColumn("blog_posts", "display_date");
    }

}
