import { MigrationInterface, QueryRunner } from "typeorm";

export class AddCardTypesAndHierarchy1770174005953 implements MigrationInterface {
    name = 'AddCardTypesAndHierarchy1770174005953'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "kanban_card_types" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "name" character varying(100) NOT NULL, "color" character varying(7) NOT NULL, "squad_id" uuid NOT NULL, CONSTRAINT "PK_62d3ef6989e11c07302882c2fbd" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "kanban_cards" ADD "type_id" uuid`);
        await queryRunner.query(`ALTER TABLE "kanban_cards" ADD "parent_id" uuid`);
        await queryRunner.query(`ALTER TABLE "kanban_card_types" ADD CONSTRAINT "FK_c878afb91961a174755ac96f170" FOREIGN KEY ("squad_id") REFERENCES "kanban_squads"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "kanban_cards" ADD CONSTRAINT "FK_e61ba19d6d58cf348c74cd33b71" FOREIGN KEY ("type_id") REFERENCES "kanban_card_types"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "kanban_cards" ADD CONSTRAINT "FK_95de22629419020d3cb9d1fb609" FOREIGN KEY ("parent_id") REFERENCES "kanban_cards"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "kanban_cards" DROP CONSTRAINT "FK_95de22629419020d3cb9d1fb609"`);
        await queryRunner.query(`ALTER TABLE "kanban_cards" DROP CONSTRAINT "FK_e61ba19d6d58cf348c74cd33b71"`);
        await queryRunner.query(`ALTER TABLE "kanban_card_types" DROP CONSTRAINT "FK_c878afb91961a174755ac96f170"`);
        await queryRunner.query(`ALTER TABLE "kanban_cards" DROP COLUMN "parent_id"`);
        await queryRunner.query(`ALTER TABLE "kanban_cards" DROP COLUMN "type_id"`);
        await queryRunner.query(`DROP TABLE "kanban_card_types"`);
    }

}
