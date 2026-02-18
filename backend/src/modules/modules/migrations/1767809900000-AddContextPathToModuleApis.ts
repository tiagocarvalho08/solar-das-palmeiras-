import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class AddContextPathToModuleApis1767809900000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // Verificar se a coluna já existe para garantir idempotência
        const table = await queryRunner.getTable("module_apis");
        if (table && !table.findColumnByName("context_path")) {
            await queryRunner.addColumn("module_apis", new TableColumn({
                name: "context_path",
                type: "varchar",
                isNullable: true
            }));
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        const table = await queryRunner.getTable("module_apis");
        if (table && table.findColumnByName("context_path")) {
            await queryRunner.dropColumn("module_apis", "context_path");
        }
    }
}
