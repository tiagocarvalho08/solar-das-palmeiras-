import { MigrationInterface, QueryRunner } from "typeorm";

export class EnhanceDumontSteps1713124200000 implements MigrationInterface {
    name = 'EnhanceDumontSteps1713124200000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // 1. Adicionar colunas novas
        await queryRunner.query(`ALTER TABLE "dumont_step" ADD "key" character varying(100)`);
        await queryRunner.query(`ALTER TABLE "dumont_step" ADD "order" integer NOT NULL DEFAULT 0`);
        await queryRunner.query(`ALTER TABLE "dumont_step" ADD "is_active" boolean NOT NULL DEFAULT true`);

        // 2. Remover registro do módulo Crachá se existir
        await queryRunner.query(`DELETE FROM "modules_base_modules" WHERE "key" = 'cracha'`);

        // 3. Preencher dados iniciais para os steps existentes
        const steps = await queryRunner.query(`SELECT id, title FROM "dumont_step" ORDER BY title ASC`);
        for (let i = 0; i < steps.length; i++) {
            const step = steps[i];
            const baseKey = step.title.toLowerCase()
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "")
                .replace(/\s+/g, '_')
                .replace(/[^\w]/g, '');
            // Garantir unicidade da chave gerada na migração
            const key = `${baseKey}_${i}`;
            await queryRunner.query(`UPDATE "dumont_step" SET "key" = '${key}', "order" = ${i * 10} WHERE id = '${step.id}'`);
        }

        // 4. Aplicar restrições
        await queryRunner.query(`ALTER TABLE "dumont_step" ALTER COLUMN "key" SET NOT NULL`);
        await queryRunner.query(`ALTER TABLE "dumont_step" ADD CONSTRAINT "UQ_dumont_step_key" UNIQUE ("key")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "dumont_step" DROP CONSTRAINT "UQ_dumont_step_key"`);
        await queryRunner.query(`ALTER TABLE "dumont_step" DROP COLUMN "is_active"`);
        await queryRunner.query(`ALTER TABLE "dumont_step" DROP COLUMN "order"`);
        await queryRunner.query(`ALTER TABLE "dumont_step" DROP COLUMN "key"`);
    }
}
