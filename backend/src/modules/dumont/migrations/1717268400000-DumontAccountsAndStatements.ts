import { MigrationInterface, QueryRunner } from "typeorm";

export class DumontAccountsAndStatements1717268400000 implements MigrationInterface {
    name = 'DumontAccountsAndStatements1717268400000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // 1. Criar tabela de contas Dumont
        await queryRunner.query(`CREATE TABLE "dumont_account" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "name" character varying(255) NOT NULL,
            "organizational_unit_id" uuid NOT NULL,
            "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            CONSTRAINT "PK_dumont_account_id" PRIMARY KEY ("id"),
            CONSTRAINT "FK_dumont_account_ou" FOREIGN KEY ("organizational_unit_id")
                REFERENCES "organizational_units_base"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        )`);

        // 2. Criar índice na UO da conta
        await queryRunner.query(`CREATE INDEX "IDX_dumont_account_ou" ON "dumont_account" ("organizational_unit_id")`);

        // 3. Criar tabela de lançamentos de extrato
        await queryRunner.query(`CREATE TABLE "dumont_statement_entry" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "account_id" uuid NOT NULL,
            "functionality_name" character varying(255) NOT NULL,
            "status" character varying(50) NOT NULL,
            "credits_consumed" integer NOT NULL DEFAULT 0,
            "detailed_text" text NOT NULL,
            "delivery_summary" text,
            "credits_justification" text,
            "observations" text,
            "created_by_user_id" uuid NOT NULL,
            "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
            CONSTRAINT "PK_dumont_statement_entry_id" PRIMARY KEY ("id"),
            CONSTRAINT "FK_dumont_statement_account" FOREIGN KEY ("account_id")
                REFERENCES "dumont_account"("id") ON DELETE CASCADE ON UPDATE NO ACTION,
            CONSTRAINT "FK_dumont_statement_user" FOREIGN KEY ("created_by_user_id")
                REFERENCES "users_users"("id") ON DELETE RESTRICT ON UPDATE NO ACTION
        )`);

        // 4. Criar índices para extrato
        await queryRunner.query(`CREATE INDEX "IDX_dumont_statement_account" ON "dumont_statement_entry" ("account_id")`);
        await queryRunner.query(`CREATE INDEX "IDX_dumont_statement_status" ON "dumont_statement_entry" ("status")`);
        await queryRunner.query(`CREATE INDEX "IDX_dumont_statement_created_by" ON "dumont_statement_entry" ("created_by_user_id")`);

        // 5. Adicionar coluna account_id ao workflow existente (nullable para compatibilidade)
        await queryRunner.query(`ALTER TABLE "dumont_workflow" ADD COLUMN "account_id" uuid`);
        await queryRunner.query(`ALTER TABLE "dumont_workflow" ADD CONSTRAINT "FK_dumont_workflow_account" FOREIGN KEY ("account_id") REFERENCES "dumont_account"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`CREATE INDEX "IDX_dumont_workflow_account" ON "dumont_workflow" ("account_id")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Reverter em ordem inversa
        await queryRunner.query(`DROP INDEX "IDX_dumont_workflow_account"`);
        await queryRunner.query(`ALTER TABLE "dumont_workflow" DROP CONSTRAINT "FK_dumont_workflow_account"`);
        await queryRunner.query(`ALTER TABLE "dumont_workflow" DROP COLUMN "account_id"`);

        await queryRunner.query(`DROP INDEX "IDX_dumont_statement_created_by"`);
        await queryRunner.query(`DROP INDEX "IDX_dumont_statement_status"`);
        await queryRunner.query(`DROP INDEX "IDX_dumont_statement_account"`);
        await queryRunner.query(`DROP TABLE "dumont_statement_entry"`);

        await queryRunner.query(`DROP INDEX "IDX_dumont_account_ou"`);
        await queryRunner.query(`DROP TABLE "dumont_account"`);
    }
}
