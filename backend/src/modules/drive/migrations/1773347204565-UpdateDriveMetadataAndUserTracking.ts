import { MigrationInterface, QueryRunner, TableColumn, TableForeignKey } from "typeorm";

export class UpdateDriveMetadataAndUserTracking1773347204565 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        // 1. Adicionar coluna metadata em drive_files
        await queryRunner.addColumn("drive_files", new TableColumn({
            name: "metadata",
            type: "jsonb",
            isNullable: true
        }));

        // 2. Adicionar coluna user_id em drive_file_versions
        await queryRunner.addColumn("drive_file_versions", new TableColumn({
            name: "user_id",
            type: "uuid",
            isNullable: true
        }));

        // 3. Adicionar Foreign Key para users_users
        await queryRunner.createForeignKey("drive_file_versions", new TableForeignKey({
            columnNames: ["user_id"],
            referencedColumnNames: ["id"],
            referencedTableName: "users_users",
            onDelete: "SET NULL"
        }));
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        const table = await queryRunner.getTable("drive_file_versions");
        const foreignKey = table?.foreignKeys.find(fk => fk.columnNames.indexOf("user_id") !== -1);
        if (foreignKey) {
            await queryRunner.dropForeignKey("drive_file_versions", foreignKey);
        }
        await queryRunner.dropColumn("drive_file_versions", "user_id");
        await queryRunner.dropColumn("drive_files", "metadata");
    }

}
