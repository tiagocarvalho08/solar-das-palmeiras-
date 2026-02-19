import { MigrationInterface, QueryRunner } from "typeorm";

export class PermissionsBaseline1700000000009 implements MigrationInterface {
    name = 'PermissionsBaseline1700000000009'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Limpeza CASCADE para subida limpa
        await queryRunner.query(`DROP TABLE IF EXISTS "permissions_permission_positions" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "permissions_request_permissions" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "permissions_user_permissions" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "permissions_settings" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "permissions_base_permissions" CASCADE`);
        await queryRunner.query(`DROP TYPE IF EXISTS "public"."permission_requests_status_enum" CASCADE`);

        await queryRunner.query(`CREATE TABLE "permissions_base_permissions" (
            "id" character varying NOT NULL,
            "module" character varying NOT NULL,
            "name" character varying NOT NULL,
            "description" text NOT NULL,
            "is_sensitive" boolean NOT NULL DEFAULT false,
            "responsible_unit_id" uuid,
            "end_date" TIMESTAMP,
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "PK_permissions_id" PRIMARY KEY ("id")
        )`);

        await queryRunner.query(`CREATE TABLE "permissions_settings" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "key" character varying NOT NULL,
            "value" text,
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "PK_permissions_settings_id" PRIMARY KEY ("id"),
            CONSTRAINT "UQ_permissions_settings_key" UNIQUE ("key")
        )`);

        await queryRunner.query(`CREATE TABLE "permissions_user_permissions" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "user_id" uuid NOT NULL,
            "permission_id" character varying NOT NULL,
            "granted_at" TIMESTAMP NOT NULL DEFAULT now(),
            "expires_at" TIMESTAMP,
            "granted_by_user_id" uuid,
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "PK_permissions_user_permissions_id" PRIMARY KEY ("id")
        )`);

        await queryRunner.query(`CREATE TYPE "public"."permission_requests_status_enum" AS ENUM('PENDING', 'APPROVED', 'DENIED', 'EXPIRED')`);

        await queryRunner.query(`CREATE TABLE "permissions_request_permissions" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "user_id" uuid NOT NULL,
            "permission_id" character varying NOT NULL,
            "status" "public"."permission_requests_status_enum" NOT NULL DEFAULT 'PENDING',
            "requested_at" TIMESTAMP NOT NULL DEFAULT now(),
            "requested_expires_at" TIMESTAMP,
            "approver_user_id" uuid,
            "denial_reason" text,
            "is_resubmission" boolean NOT NULL DEFAULT false,
            "justification" text,
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "PK_permissions_request_permissions_id" PRIMARY KEY ("id")
        )`);

        await queryRunner.query(`CREATE TABLE "permissions_permission_positions" (
            "permission_id" character varying NOT NULL,
            "position_id" uuid NOT NULL,
            CONSTRAINT "PK_permissions_permission_positions" PRIMARY KEY ("permission_id", "position_id")
        )`);

        // Foreign Keys
        await queryRunner.query(`ALTER TABLE "permissions_base_permissions" ADD CONSTRAINT "FK_permissions_responsible_unit" FOREIGN KEY ("responsible_unit_id") REFERENCES "organizational_units_base"("id") ON DELETE SET NULL`);
        await queryRunner.query(`ALTER TABLE "permissions_user_permissions" ADD CONSTRAINT "FK_permissions_user" FOREIGN KEY ("user_id") REFERENCES "users_users"("id") ON DELETE CASCADE`);
        await queryRunner.query(`ALTER TABLE "permissions_user_permissions" ADD CONSTRAINT "FK_permissions_permission" FOREIGN KEY ("permission_id") REFERENCES "permissions_base_permissions"("id") ON DELETE CASCADE`);
        await queryRunner.query(`ALTER TABLE "permissions_user_permissions" ADD CONSTRAINT "FK_permissions_granted_by" FOREIGN KEY ("granted_by_user_id") REFERENCES "users_users"("id") ON DELETE SET NULL`);
        await queryRunner.query(`ALTER TABLE "permissions_request_permissions" ADD CONSTRAINT "FK_permissions_request_user" FOREIGN KEY ("user_id") REFERENCES "users_users"("id") ON DELETE CASCADE`);
        await queryRunner.query(`ALTER TABLE "permissions_request_permissions" ADD CONSTRAINT "FK_permissions_request_permission" FOREIGN KEY ("permission_id") REFERENCES "permissions_base_permissions"("id") ON DELETE CASCADE`);
        await queryRunner.query(`ALTER TABLE "permissions_request_permissions" ADD CONSTRAINT "FK_permissions_request_approver" FOREIGN KEY ("approver_user_id") REFERENCES "users_users"("id") ON DELETE SET NULL`);
        await queryRunner.query(`ALTER TABLE "permissions_permission_positions" ADD CONSTRAINT "FK_permissions_pos_perm" FOREIGN KEY ("permission_id") REFERENCES "permissions_base_permissions"("id") ON DELETE CASCADE`);
        await queryRunner.query(`ALTER TABLE "permissions_permission_positions" ADD CONSTRAINT "FK_permissions_pos_pos" FOREIGN KEY ("position_id") REFERENCES "positions_base"("id") ON DELETE CASCADE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }
}
