import { MigrationInterface, QueryRunner } from "typeorm";

export class Baseline1767647020840 implements MigrationInterface {
    name = 'Baseline1767647020840'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "user_social_links" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "network" character varying NOT NULL, "url" character varying NOT NULL, "userId" uuid, CONSTRAINT "PK_b4c7169f96da377cc8300db0993" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TYPE "public"."users_status_enum" AS ENUM('ACTIVE', 'INACTIVE', 'INVITED')`);
        await queryRunner.query(`CREATE TABLE "users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "full_name" character varying NOT NULL, "preferred_name" character varying NOT NULL, "personal_email" character varying NOT NULL, "primary_phone" character varying NOT NULL, "corporate_email" character varying, "secondary_phone" character varying, "document_id" character varying, "date_of_birth" date, "locale" character varying, "timezone" character varying, "username" character varying NOT NULL, "password_hash" character varying NOT NULL, "force_password_reset" boolean NOT NULL DEFAULT false, "allow_profile_visibility" boolean NOT NULL DEFAULT true, "allow_email_notifications" boolean NOT NULL DEFAULT true, "allow_marketing_emails" boolean NOT NULL DEFAULT false, "organizational_unit_id" character varying NOT NULL, "employee_code" character varying, "job_title" character varying, "manager_user_id" character varying, "status" "public"."users_status_enum" NOT NULL DEFAULT 'INVITED', "bio" character varying(2000), "headline" character varying, CONSTRAINT "UQ_fe0bb3f6520ee0469504521e710" UNIQUE ("username"), CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "user_social_links" ADD CONSTRAINT "FK_d14976037068bea649dbccc172a" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user_social_links" DROP CONSTRAINT "FK_d14976037068bea649dbccc172a"`);
        await queryRunner.query(`DROP TABLE "users"`);
        await queryRunner.query(`DROP TYPE "public"."users_status_enum"`);
        await queryRunner.query(`DROP TABLE "user_social_links"`);
    }

}
