import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class AddObservationsToGoal1772131800000 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.addColumn("campaigns_goals", new TableColumn({
            name: "observations",
            type: "text",
            isNullable: true
        }));
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropColumn("campaigns_goals", "observations");
    }

}
