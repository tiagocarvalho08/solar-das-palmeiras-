import { MigrationInterface, QueryRunner } from "typeorm";

export class AddSprintIdToChat1770125553225 implements MigrationInterface {
    name = 'AddSprintIdToChat1770125553225'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "kanban_squad_messages" ADD "sprint_id" uuid`);
        await queryRunner.query(`ALTER TABLE "kanban_squad_messages" ADD CONSTRAINT "FK_ee0e442e3dd5a8dc4aa798fc112" FOREIGN KEY ("sprint_id") REFERENCES "kanban_sprints"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "kanban_squad_messages" DROP CONSTRAINT "FK_ee0e442e3dd5a8dc4aa798fc112"`);
        await queryRunner.query(`ALTER TABLE "kanban_squad_messages" DROP COLUMN "sprint_id"`);
    }

}
