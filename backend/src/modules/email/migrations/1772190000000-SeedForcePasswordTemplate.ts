import { MigrationInterface, QueryRunner } from "typeorm";

export class SeedForcePasswordTemplate1772190000000 implements MigrationInterface {
    name = 'SeedForcePasswordTemplate1772190000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            INSERT INTO "email_templates" ("name", "subject", "body", "language", "active")
            VALUES (
                'FORCE_PASSWORD_CHANGE',
                'Código de Verificação para Troca de Senha',
                '<p>Olá,</p><p>Seu código de verificação para realizar a troca obrigatória de senha é: <strong>{{token}}</strong></p><p>Este código expira em 15 minutos.</p>',
                'pt-BR',
                true
            )
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DELETE FROM "email_templates" WHERE "name" = 'FORCE_PASSWORD_CHANGE'`);
    }
}
