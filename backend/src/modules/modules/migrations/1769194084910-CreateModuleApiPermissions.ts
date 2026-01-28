import { MigrationInterface, QueryRunner, Table, TableForeignKey } from "typeorm";

export class CreateModuleApiPermissions1769194084910 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.createTable(new Table({
            name: "module_api_permissions",
            columns: [
                {
                    name: "id",
                    type: "uuid",
                    isPrimary: true,
                    isGenerated: true,
                    generationStrategy: "uuid"
                },
                {
                    name: "apiId",
                    type: "uuid"
                },
                {
                    name: "method",
                    type: "varchar"
                },
                {
                    name: "permissionKey",
                    type: "varchar"
                },
                {
                    name: "created_at",
                    type: "timestamp",
                    default: "now()"
                },
                {
                    name: "updated_at",
                    type: "timestamp",
                    default: "now()"
                }
            ]
        }), true);

        await queryRunner.createForeignKey("module_api_permissions", new TableForeignKey({
            columnNames: ["apiId"],
            referencedColumnNames: ["id"],
            referencedTableName: "module_apis",
            onDelete: "CASCADE"
        }));
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        const table = await queryRunner.getTable("module_api_permissions");
        if (table) {
            const foreignKey = table.foreignKeys.find(fk => fk.columnNames.indexOf("apiId") !== -1);
            if (foreignKey) {
                await queryRunner.dropForeignKey("module_api_permissions", foreignKey);
            }
        }
        await queryRunner.dropTable("module_api_permissions");
    }

}
