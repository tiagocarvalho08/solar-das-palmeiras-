import { MigrationInterface, QueryRunner, TableColumn, TableIndex } from "typeorm";

export class AddConfirmationFieldsToGoals1772118113297 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.addColumns("campaigns_goals", [
            new TableColumn({
                name: "email",
                type: "varchar",
                length: "255",
                isNullable: true
            }),
            new TableColumn({
                name: "phone_number",
                type: "varchar",
                length: "20",
                isNullable: true
            }),
            new TableColumn({
                name: "confirmation_status",
                type: "varchar",
                length: "50",
                default: "'Pendente'"
            }),
            new TableColumn({
                name: "confirmation_token",
                type: "uuid",
                isNullable: true
            }),
            new TableColumn({
                name: "confirmed_at",
                type: "timestamp",
                isNullable: true
            }),
            new TableColumn({
                name: "address_id",
                type: "uuid",
                isNullable: true
            })
        ]);

        await queryRunner.createIndex("campaigns_goals", new TableIndex({
            name: "IDX_CAMPAIGN_GOAL_CONFIRMATION_TOKEN",
            columnNames: ["confirmation_token"]
        }));
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropIndex("campaigns_goals", "IDX_CAMPAIGN_GOAL_CONFIRMATION_TOKEN");
        await queryRunner.dropColumns("campaigns_goals", [
            "email",
            "phone_number",
            "confirmation_status",
            "confirmation_token",
            "confirmed_at",
            "address_id"
        ]);
    }

}
