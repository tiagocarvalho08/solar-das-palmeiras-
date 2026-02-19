import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class UsersBaseline1770000000000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // 1. Renomeação Dinâmica para migração de dados (se necessário)
        await queryRunner.query(`
            DO $$ 
            BEGIN 
                -- Renomear users para users_users se existir
                IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'users') AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'users_users') THEN
                    ALTER TABLE "users" RENAME TO "users_users";
                END IF;

                -- Renomear user_social_links para users_social_links se existir
                IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_social_links') AND NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'users_social_links') THEN
                    ALTER TABLE "user_social_links" RENAME TO "users_social_links";
                END IF;
            END $$;
        `);

        // 2. Garantir Tabela users_users
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "users_users" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                "full_name" character varying,
                "preferred_name" character varying,
                "personal_email" character varying,
                "primary_phone" character varying,
                "corporate_email" character varying,
                "secondary_phone" character varying,
                "document_id" character varying,
                "date_of_birth" date,
                "locale" character varying,
                "timezone" character varying,
                "username" character varying,
                "password_hash" character varying,
                "force_password_reset" boolean DEFAULT false,
                "mfa_enabled" boolean DEFAULT false,
                "mfa_secret" character varying,
                "email_verified" boolean DEFAULT false,
                "email_verification_token" character varying,
                "password_updated_at" TIMESTAMP,
                "allow_profile_visibility" boolean DEFAULT true,
                "allow_email_notifications" boolean DEFAULT true,
                "allow_marketing_emails" boolean DEFAULT false,
                "organizational_unit_id" uuid,
                "employee_code" character varying,
                "job_title" character varying,
                "position_id" uuid,
                "manager_user_id" uuid,
                "status" character varying DEFAULT 'INVITED',
                "bio" character varying(2000),
                "headline" character varying,
                CONSTRAINT "PK_users_users_id" PRIMARY KEY ("id")
            )
        `);

        // 3. Garantir Tabela users_social_links
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "users_social_links" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                "network" character varying,
                "url" character varying,
                "user_id" uuid,
                CONSTRAINT "PK_users_social_links_id" PRIMARY KEY ("id")
            )
        `);

        // 4. Garantir Colunas Específicas (Sincronização Idempotente)
        await this.syncTableColumns(queryRunner);

        // 5. Garantir Unique Constraint no username
        await queryRunner.query(`
            DO $$ 
            BEGIN 
                IF NOT EXISTS (SELECT 1 FROM information_schema.table_constraints WHERE constraint_name = 'UQ_users_users_username') THEN
                    ALTER TABLE "users_users" ADD CONSTRAINT "UQ_users_users_username" UNIQUE ("username");
                END IF;
            END $$;
        `);
    }

    private async syncTableColumns(queryRunner: QueryRunner) {
        const userTable = await queryRunner.getTable("users_users");
        if (userTable) {
            // Exemplo de colunas que podem ter sido adicionadas depois
            const columnsToAdd = [
                { name: "bio", type: "varchar", length: "2000", isNullable: true },
                { name: "headline", type: "varchar", isNullable: true },
                { name: "position_id", type: "uuid", isNullable: true }
            ];

            for (const col of columnsToAdd) {
                if (!userTable.findColumnByName(col.name)) {
                    await queryRunner.addColumn("users_users", new TableColumn(col));
                }
            }
        }

        const socialTable = await queryRunner.getTable("users_social_links");
        if (socialTable) {
            if (!socialTable.findColumnByName("user_id") && socialTable.findColumnByName("userId")) {
                await queryRunner.query(`ALTER TABLE "users_social_links" RENAME COLUMN "userId" TO "user_id"`);
            }
            if (!socialTable.findColumnByName("created_at")) {
                await queryRunner.addColumn("users_social_links", new TableColumn({ name: "created_at", type: "timestamp", default: "now()" }));
            }
            if (!socialTable.findColumnByName("updated_at")) {
                await queryRunner.addColumn("users_social_links", new TableColumn({ name: "updated_at", type: "timestamp", default: "now()" }));
            }
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }
}
