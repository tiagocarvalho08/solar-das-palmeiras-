import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateAdminUserFixed1770000000010 implements MigrationInterface {
    name = 'CreateAdminUserFixed1770000000010';

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Inserir usuário admin padrão: admin / admin123
        // Hash gerado: $2b$10$qp2LqbJtWz2FSkEZBmAVa.Ms1Wd1n0SOm8W.YqKlG.383rQQMsPLO
        await queryRunner.query(`
            INSERT INTO users_users (
                id, 
                full_name, 
                preferred_name,
                username, 
                password_hash, 
                status, 
                password_updated_at,
                personal_email,
                primary_phone,
                email_verified
            ) VALUES (
                '00000000-0000-0000-0000-000000000001',
                'Administrador do Sistema',
                'Admin',
                'admin',
                '$2b$10$qp2LqbJtWz2FSkEZBmAVa.Ms1Wd1n0SOm8W.YqKlG.383rQQMsPLO',
                'ACTIVE',
                NOW(),
                'admin@tuhe.com.br',
                '0000000000',
                true
            ) ON CONFLICT (username) DO UPDATE SET 
                password_hash = EXCLUDED.password_hash,
                status = 'ACTIVE',
                email_verified = true;
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DELETE FROM users_users WHERE username = 'admin'`);
    }

}
