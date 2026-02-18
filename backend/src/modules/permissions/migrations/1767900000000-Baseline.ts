import { MigrationInterface, QueryRunner } from "typeorm";

export class BaselinePermissions1767900000000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "permissions" ("id" character varying NOT NULL, "module" character varying NOT NULL, "name" character varying NOT NULL, "description" text NOT NULL, "is_sensitive" boolean NOT NULL DEFAULT false, "responsible_unit_id" uuid, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_920331560282b8bd21bb02290df" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "user_permissions" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "permission_id" character varying NOT NULL, "granted_at" TIMESTAMP NOT NULL DEFAULT now(), "expires_at" TIMESTAMP, "granted_by_user_id" uuid, CONSTRAINT "PK_01f4295968ba33d73926684264f" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "permission_settings" ("key" character varying NOT NULL, "value" text, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_0e28bc17726f4f03cb1702dc3f0" PRIMARY KEY ("key"))`);
        await queryRunner.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'permission_requests_status_enum') THEN CREATE TYPE "public"."permission_requests_status_enum" AS ENUM('PENDING', 'APPROVED', 'DENIED', 'EXPIRED'); END IF; END $$;`);
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "permission_requests" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "user_id" uuid NOT NULL, "permission_id" character varying NOT NULL, "status" "public"."permission_requests_status_enum" NOT NULL DEFAULT 'PENDING', "requested_at" TIMESTAMP NOT NULL DEFAULT now(), "requested_expires_at" TIMESTAMP, "approver_user_id" uuid, "denial_reason" text, "is_resubmission" boolean NOT NULL DEFAULT false, "justification" text, CONSTRAINT "PK_72f6b2cc018402fcaaf243d1821" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "permission_positions" ("permission_id" character varying NOT NULL, "position_id" uuid NOT NULL, CONSTRAINT "PK_fb679a29cb27bdb9b05bca98287" PRIMARY KEY ("permission_id", "position_id"))`);

        await queryRunner.query(`ALTER TABLE "permissions" DROP CONSTRAINT IF EXISTS "FK_43dc74598aff41fa40e08565673"`);
        await queryRunner.query(`ALTER TABLE "user_permissions" DROP CONSTRAINT IF EXISTS "FK_3495bd31f1862d02931e8e8d2e8"`);
        await queryRunner.query(`ALTER TABLE "user_permissions" DROP CONSTRAINT IF EXISTS "FK_8145f5fadacd311693c15e41f10"`);
        await queryRunner.query(`ALTER TABLE "user_permissions" DROP CONSTRAINT IF EXISTS "FK_9889080994ae56b1a5eb37b9905"`);
        await queryRunner.query(`ALTER TABLE "permission_requests" DROP CONSTRAINT IF EXISTS "FK_770970b4609bd7e58cd63cac52e"`);
        await queryRunner.query(`ALTER TABLE "permission_requests" DROP CONSTRAINT IF EXISTS "FK_21e755cb28c44d1a28b733e3825"`);
        await queryRunner.query(`ALTER TABLE "permission_requests" DROP CONSTRAINT IF EXISTS "FK_4125a74cd533c49950c2cf94ff3"`);

        await queryRunner.query(`ALTER TABLE "permissions" ADD CONSTRAINT "FK_43dc74598aff41fa40e08565673" FOREIGN KEY ("responsible_unit_id") REFERENCES "organizational_units"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "user_permissions" ADD CONSTRAINT "FK_3495bd31f1862d02931e8e8d2e8" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "user_permissions" ADD CONSTRAINT "FK_8145f5fadacd311693c15e41f10" FOREIGN KEY ("permission_id") REFERENCES "permissions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "user_permissions" ADD CONSTRAINT "FK_9889080994ae56b1a5eb37b9905" FOREIGN KEY ("granted_by_user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "permission_requests" ADD CONSTRAINT "FK_770970b4609bd7e58cd63cac52e" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "permission_requests" ADD CONSTRAINT "FK_21e755cb28c44d1a28b733e3825" FOREIGN KEY ("permission_id") REFERENCES "permissions"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "permission_requests" ADD CONSTRAINT "FK_4125a74cd533c49950c2cf94ff3" FOREIGN KEY ("approver_user_id") REFERENCES "users"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }
}
