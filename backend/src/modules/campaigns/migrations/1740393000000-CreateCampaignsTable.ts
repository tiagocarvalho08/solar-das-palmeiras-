import { MigrationInterface, QueryRunner, Table, TableForeignKey } from "typeorm";

export class CreateCampaignsTable1740393000000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.createTable(
            new Table({
                name: "campaigns_campaigns",
                columns: [
                    {
                        name: "id",
                        type: "uuid",
                        isPrimary: true,
                        isGenerated: true,
                        generationStrategy: "uuid",
                    },
                    {
                        name: "name",
                        type: "varchar",
                        length: "255",
                        isNullable: false,
                    },
                    {
                        name: "description",
                        type: "varchar",
                        length: "1000",
                        isNullable: true,
                    },
                    {
                        name: "status",
                        type: "varchar",
                        isNullable: false,
                    },
                    {
                        name: "type",
                        type: "varchar",
                        isNullable: false,
                    },
                    {
                        name: "start_date",
                        type: "timestamp",
                        isNullable: false,
                    },
                    {
                        name: "end_date",
                        type: "timestamp",
                        isNullable: false,
                    },
                    {
                        name: "bravo_responsible_id",
                        type: "uuid",
                        isNullable: false,
                    },
                    {
                        name: "client_unit_id",
                        type: "uuid",
                        isNullable: false,
                    },
                    {
                        name: "client_responsible_id",
                        type: "uuid",
                        isNullable: false,
                    },
                    {
                        name: "created_at",
                        type: "timestamp",
                        default: "now()",
                    },
                    {
                        name: "updated_at",
                        type: "timestamp",
                        default: "now()",
                    },
                    {
                        name: "deleted_at",
                        type: "timestamp",
                        isNullable: true,
                    },
                ],
            }),
            true
        );

        await queryRunner.createForeignKeys("campaigns_campaigns", [
            new TableForeignKey({
                columnNames: ["bravo_responsible_id"],
                referencedColumnNames: ["id"],
                referencedTableName: "users_users",
                onDelete: "RESTRICT",
            }),
            new TableForeignKey({
                columnNames: ["client_unit_id"],
                referencedColumnNames: ["id"],
                referencedTableName: "organizational_units_base",
                onDelete: "RESTRICT",
            }),
            new TableForeignKey({
                columnNames: ["client_responsible_id"],
                referencedColumnNames: ["id"],
                referencedTableName: "users_users",
                onDelete: "RESTRICT",
            }),
        ]);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropTable("campaigns_campaigns");
    }
}
