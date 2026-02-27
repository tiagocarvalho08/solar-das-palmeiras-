import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Migration para adicionar a coluna anchor_id na tabela sessions_portal_
 * e garantir que a coluna origem existe na tabela address_master.
 * 
 * Corrige os erros:
 * - QueryFailedError: column "anchor_id" of relation "sessions_portal_" does not exist
 * - Garante coluna origem em address_master (idempotente)
 */
export class AddMissingColumns1772140000000 implements MigrationInterface {
    name = 'AddMissingColumns1772140000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Adicionar anchor_id na tabela sessions_portal_ (se não existir)
        const hasAnchorId = await queryRunner.query(`
            SELECT column_name FROM information_schema.columns 
            WHERE table_name = 'sessions_portal_' AND column_name = 'anchor_id'
        `);
        if (hasAnchorId.length === 0) {
            await queryRunner.query(`ALTER TABLE "sessions_portal_" ADD "anchor_id" character varying`);
        }

        // Garantir coluna origem em address_master (idempotente)
        const hasOrigem = await queryRunner.query(`
            SELECT column_name FROM information_schema.columns 
            WHERE table_name = 'address_master' AND column_name = 'origem'
        `);
        if (hasOrigem.length === 0) {
            await queryRunner.query(`ALTER TABLE "address_master" ADD "origem" character varying(20) NOT NULL DEFAULT 'API'`);
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "sessions_portal_" DROP COLUMN IF EXISTS "anchor_id"`);
        await queryRunner.query(`ALTER TABLE "address_master" DROP COLUMN IF EXISTS "origem"`);
    }
}
