import { MigrationInterface, QueryRunner } from "typeorm";

export class AddSquadMessageAndCompletedAt1770064523963 implements MigrationInterface {
    name = 'AddSquadMessageAndCompletedAt1770064523963'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "kanban_squad_messages" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "content" text NOT NULL, "squad_id" uuid NOT NULL, "author_id" uuid NOT NULL, "parent_message_id" uuid, CONSTRAINT "PK_1280baaa3665aa1cb1e8048e082" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "kanban_cards" ADD "completed_at" TIMESTAMP`);
        await queryRunner.query(`ALTER TABLE "kanban_squad_messages" ADD CONSTRAINT "FK_52dea8dcfa9714bb215120cbde7" FOREIGN KEY ("squad_id") REFERENCES "kanban_squads"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "kanban_squad_messages" ADD CONSTRAINT "FK_797fa218d90a56cf63e48effc15" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "kanban_squad_messages" ADD CONSTRAINT "FK_3d987e4cfd6708e019131609bef" FOREIGN KEY ("parent_message_id") REFERENCES "kanban_squad_messages"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "kanban_squad_messages" DROP CONSTRAINT "FK_3d987e4cfd6708e019131609bef"`);
        await queryRunner.query(`ALTER TABLE "kanban_squad_messages" DROP CONSTRAINT "FK_797fa218d90a56cf63e48effc15"`);
        await queryRunner.query(`ALTER TABLE "kanban_squad_messages" DROP CONSTRAINT "FK_52dea8dcfa9714bb215120cbde7"`);
        await queryRunner.query(`ALTER TABLE "kanban_cards" DROP COLUMN "completed_at"`);
        await queryRunner.query(`DROP TABLE "kanban_squad_messages"`);
    }

}
