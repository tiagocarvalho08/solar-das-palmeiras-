import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableIndex } from "typeorm";

export class CreateCampaignsGoals1740394000000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // Tabela de lotes/versões de importação
        await queryRunner.createTable(
            new Table({
                name: "campaigns_goal_imports",
                columns: [
                    {
                        name: "id",
                        type: "uuid",
                        isPrimary: true,
                        isGenerated: true,
                        generationStrategy: "uuid",
                    },
                    {
                        name: "campaign_id",
                        type: "uuid",
                        isNullable: false,
                    },
                    {
                        name: "group_type",
                        type: "varchar",
                        length: "20",
                        isNullable: false,
                    },
                    {
                        name: "goal_type",
                        type: "varchar",
                        length: "20",
                        isNullable: false,
                    },
                    {
                        name: "version",
                        type: "int",
                        isNullable: false,
                    },
                    {
                        name: "file_name",
                        type: "varchar",
                        length: "500",
                        isNullable: false,
                    },
                    {
                        name: "total_records",
                        type: "int",
                        isNullable: false,
                    },
                    {
                        name: "is_active",
                        type: "boolean",
                        default: true,
                    },
                    {
                        name: "imported_by_id",
                        type: "uuid",
                        isNullable: false,
                    },
                    {
                        name: "imported_by_name",
                        type: "varchar",
                        length: "255",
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
                ],
            }),
            true,
        );

        // Tabela de metas individuais
        await queryRunner.createTable(
            new Table({
                name: "campaigns_goals",
                columns: [
                    {
                        name: "id",
                        type: "uuid",
                        isPrimary: true,
                        isGenerated: true,
                        generationStrategy: "uuid",
                    },
                    {
                        name: "import_id",
                        type: "uuid",
                        isNullable: false,
                    },
                    {
                        name: "participant_code",
                        type: "varchar",
                        length: "100",
                        isNullable: false,
                    },
                    {
                        name: "participant_name",
                        type: "varchar",
                        length: "255",
                        isNullable: false,
                    },
                    {
                        name: "ranking_position",
                        type: "int",
                        isNullable: true,
                    },
                    {
                        name: "score",
                        type: "varchar",
                        length: "100",
                        isNullable: false,
                    },
                    {
                        name: "group_name",
                        type: "varchar",
                        length: "255",
                        isNullable: false,
                    },
                    {
                        name: "gap_value",
                        type: "varchar",
                        length: "100",
                        isNullable: true,
                    },
                    {
                        name: "user_id",
                        type: "uuid",
                        isNullable: true,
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
                ],
            }),
            true,
        );

        // Foreign Keys
        await queryRunner.createForeignKeys("campaigns_goal_imports", [
            new TableForeignKey({
                columnNames: ["campaign_id"],
                referencedColumnNames: ["id"],
                referencedTableName: "campaigns_campaigns",
                onDelete: "CASCADE",
            }),
        ]);

        await queryRunner.createForeignKeys("campaigns_goals", [
            new TableForeignKey({
                columnNames: ["import_id"],
                referencedColumnNames: ["id"],
                referencedTableName: "campaigns_goal_imports",
                onDelete: "CASCADE",
            }),
            new TableForeignKey({
                columnNames: ["user_id"],
                referencedColumnNames: ["id"],
                referencedTableName: "users_users",
                onDelete: "SET NULL",
            }),
        ]);

        // Índices
        await queryRunner.createIndex("campaigns_goal_imports",
            new TableIndex({
                name: "IDX_goal_imports_campaign_id",
                columnNames: ["campaign_id"],
            }),
        );

        await queryRunner.createIndex("campaigns_goal_imports",
            new TableIndex({
                name: "IDX_goal_imports_active",
                columnNames: ["campaign_id", "group_type", "goal_type", "is_active"],
            }),
        );

        await queryRunner.createIndex("campaigns_goals",
            new TableIndex({
                name: "IDX_goals_import_id",
                columnNames: ["import_id"],
            }),
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropTable("campaigns_goals");
        await queryRunner.dropTable("campaigns_goal_imports");
    }
}
