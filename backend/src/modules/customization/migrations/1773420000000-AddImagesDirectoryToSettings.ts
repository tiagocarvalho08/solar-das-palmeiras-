import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class AddImagesDirectoryToSettings1773420000000 implements MigrationInterface {
    name = 'AddImagesDirectoryToSettings1773420000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.addColumn(
            "settings",
            new TableColumn({
                name: "images_directory",
                type: "varchar",
                isNullable: true,
                default: "'\\\\'",
            }),
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropColumn("settings", "images_directory");
    }
}
