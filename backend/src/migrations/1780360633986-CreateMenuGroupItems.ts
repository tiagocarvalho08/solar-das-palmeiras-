import { MigrationInterface, QueryRunner, Table } from "typeorm";

export class CreateMenuGroupItems1780360633986 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.createTable(new Table({
            name: "menu_group_items",
            columns: [
                {
                    name: "id",
                    type: "uuid",
                    isPrimary: true,
                    isGenerated: true,
                    generationStrategy: "uuid",
                },
                {
                    name: "group_id",
                    type: "uuid",
                    isNullable: false,
                },
                {
                    name: "label",
                    type: "varchar",
                    isNullable: false,
                },
                {
                    name: "path",
                    type: "varchar",
                    isNullable: false,
                },
                {
                    name: "icon",
                    type: "varchar",
                    isNullable: false,
                },
                {
                    name: "order",
                    type: "integer",
                    default: 0,
                    isNullable: false,
                },
                {
                    name: "created_at",
                    type: "timestamp",
                    default: "now()",
                    isNullable: false,
                },
                {
                    name: "updated_at",
                    type: "timestamp",
                    default: "now()",
                    isNullable: false,
                }
            ]
        }), true);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropTable("menu_group_items");
    }

}
