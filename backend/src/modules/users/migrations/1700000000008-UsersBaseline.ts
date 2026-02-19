import { MigrationInterface, QueryRunner } from "typeorm";

export class UsersBaseline1700000000008 implements MigrationInterface {
    name = 'UsersBaseline1700000000008'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Limpeza CASCADE para subida limpa
        await queryRunner.query(`DROP TABLE IF EXISTS "users_social_links" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "users_users" CASCADE`);
        await queryRunner.query(`DROP TYPE IF EXISTS "public"."users_users_status_enum" CASCADE`);

        await queryRunner.query(`CREATE TABLE "users_users" (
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
            CONSTRAINT "PK_users_users_id" PRIMARY KEY ("id"),
            CONSTRAINT "UQ_users_users_username" UNIQUE ("username")
        )`);

        await queryRunner.query(`CREATE TABLE "users_social_links" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            "network" character varying,
            "url" character varying,
            "user_id" uuid,
            CONSTRAINT "PK_users_social_links_id" PRIMARY KEY ("id")
        )`);

        // Foreign Keys
        await queryRunner.query(`ALTER TABLE "users_users" ADD CONSTRAINT "FK_users_org_unit" FOREIGN KEY ("organizational_unit_id") REFERENCES "organizational_units_base"("id") ON DELETE SET NULL`);
        await queryRunner.query(`ALTER TABLE "users_users" ADD CONSTRAINT "FK_users_position" FOREIGN KEY ("position_id") REFERENCES "positions_base"("id") ON DELETE SET NULL`);
        await queryRunner.query(`ALTER TABLE "users_users" ADD CONSTRAINT "FK_users_manager" FOREIGN KEY ("manager_user_id") REFERENCES "users_users"("id") ON DELETE SET NULL`);
        await queryRunner.query(`ALTER TABLE "users_social_links" ADD CONSTRAINT "FK_users_social_user" FOREIGN KEY ("user_id") REFERENCES "users_users"("id") ON DELETE CASCADE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }
}
