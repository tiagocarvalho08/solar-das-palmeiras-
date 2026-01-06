import { MigrationInterface, QueryRunner } from "typeorm";

export class RemoveTasksAndDashboardMenu1767717251522 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DELETE FROM "menu_item" WHERE "path" IN ('/', '/tasks')`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Irreversível de forma automática sem backup dos dados exatos (IDs).
        // A recriação seria manual ou via seeds novamente.
    }

}
