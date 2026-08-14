import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdatePortalFieldEnumHtml1768932230001 implements MigrationInterface {
    name = 'UpdatePortalFieldEnumHtml1768932230001'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // PostgreSQL não permite adicionar valores a enums dentro de uma transação em versões antigas,
        // mas o TypeORM roda migrations em transações por padrão. 
        // Vamos usar ALTER TYPE que funciona bem a partir do Postgres 9.1
        await queryRunner.query(`ALTER TYPE "public"."fields_portal__field_type_enum" ADD VALUE 'HTML'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Remover valor de enum no Postgres é complexo e raramente necessário em rollback de dev
        // Geralmente envolve recriar o tipo, o que pode ser perigoso.
    }
}
