import { MigrationInterface, QueryRunner } from "typeorm";

export class CreatePermissionGroups1771600984469 implements MigrationInterface {
    name = 'CreatePermissionGroups1771600984469'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // 1. New Permission Tables (IF NOT EXISTS)
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "permissions_groups" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" character varying NOT NULL, "description" text, "status" character varying NOT NULL DEFAULT 'ACTIVE', "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_permissions_groups_id" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "permissions_user_groups" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "user_id" uuid NOT NULL, "group_id" uuid NOT NULL, "assigned_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_permissions_user_groups_id" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "permissions_group_permissions" ("group_id" uuid NOT NULL, "permission_id" character varying NOT NULL, CONSTRAINT "PK_permissions_group_permissions" PRIMARY KEY ("group_id", "permission_id"))`);

        // Resilient Foreign Keys for new tables
        await queryRunner.query(`ALTER TABLE "permissions_user_groups" DROP CONSTRAINT IF EXISTS "FK_permissions_user_groups_user"`);
        await queryRunner.query(`ALTER TABLE "permissions_user_groups" ADD CONSTRAINT "FK_permissions_user_groups_user" FOREIGN KEY ("user_id") REFERENCES "users_users"("id") ON DELETE CASCADE`);

        await queryRunner.query(`ALTER TABLE "permissions_user_groups" DROP CONSTRAINT IF EXISTS "FK_permissions_user_groups_group"`);
        await queryRunner.query(`ALTER TABLE "permissions_user_groups" ADD CONSTRAINT "FK_permissions_user_groups_group" FOREIGN KEY ("group_id") REFERENCES "permissions_groups"("id") ON DELETE CASCADE`);

        await queryRunner.query(`ALTER TABLE "permissions_group_permissions" DROP CONSTRAINT IF EXISTS "FK_permissions_group_permissions_group"`);
        await queryRunner.query(`ALTER TABLE "permissions_group_permissions" ADD CONSTRAINT "FK_permissions_group_permissions_group" FOREIGN KEY ("group_id") REFERENCES "permissions_groups"("id") ON DELETE CASCADE`);

        await queryRunner.query(`ALTER TABLE "permissions_group_permissions" DROP CONSTRAINT IF EXISTS "FK_permissions_group_permissions_permission"`);
        await queryRunner.query(`ALTER TABLE "permissions_group_permissions" DROP CONSTRAINT IF EXISTS "FK_83555c94ed055870834b05ffe60"`);
        await queryRunner.query(`ALTER TABLE "permissions_group_permissions" ADD CONSTRAINT "FK_permissions_group_permissions_permission" FOREIGN KEY ("permission_id") REFERENCES "permissions_base_permissions"("id") ON DELETE CASCADE`);

        // 2. Fix inconsistent columns and Data Restoration (UUID to Slug)
        const checkIdType = await queryRunner.query(`SELECT data_type FROM information_schema.columns WHERE table_name = 'permissions_base_permissions' AND column_name = 'id'`);

        // Even if type is character varying, check if data is UUID-like
        const checkData = await queryRunner.query(`SELECT id FROM permissions_base_permissions WHERE id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' OR id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' LIMIT 1`);

        if (checkIdType && checkIdType.length > 0 && (checkIdType[0].data_type === 'uuid' || checkData.length > 0)) {
            // Drop ALL possible dependent constraints
            await queryRunner.query(`ALTER TABLE "permissions_user_permissions" DROP CONSTRAINT IF EXISTS "FK_permissions_permission"`);
            await queryRunner.query(`ALTER TABLE "permissions_user_permissions" DROP CONSTRAINT IF EXISTS "FK_ac5cbc2d1a658f6283631781af4"`);

            await queryRunner.query(`ALTER TABLE "permissions_request_permissions" DROP CONSTRAINT IF EXISTS "FK_permissions_request_permission"`);
            await queryRunner.query(`ALTER TABLE "permissions_request_permissions" DROP CONSTRAINT IF EXISTS "FK_5cf1ee6f9e3eb9bee61d325b088"`);

            await queryRunner.query(`ALTER TABLE "permissions_permission_positions" DROP CONSTRAINT IF EXISTS "FK_permissions_pos_perm"`);
            await queryRunner.query(`ALTER TABLE "permissions_permission_positions" DROP CONSTRAINT IF EXISTS "FK_781e41f853b69d74a489e6f372a"`);

            await queryRunner.query(`ALTER TABLE "permissions_group_permissions" DROP CONSTRAINT IF EXISTS "FK_permissions_group_permissions_permission"`);
            await queryRunner.query(`ALTER TABLE "permissions_group_permissions" DROP CONSTRAINT IF EXISTS "FK_83555c94ed055870834b05ffe60"`);

            // Revert ID type in base table if still uuid
            if (checkIdType[0].data_type === 'uuid') {
                await queryRunner.query(`ALTER TABLE "permissions_base_permissions" DROP CONSTRAINT IF EXISTS "PK_permissions_id"`);
                await queryRunner.query(`ALTER TABLE "permissions_base_permissions" DROP CONSTRAINT IF EXISTS "PK_d3c11aa23080bbba2118dfb6420"`);
                await queryRunner.query(`ALTER TABLE "permissions_base_permissions" ALTER COLUMN "id" TYPE character varying`);
                await queryRunner.query(`ALTER TABLE "permissions_base_permissions" ADD CONSTRAINT "PK_permissions_id" PRIMARY KEY ("id")`);
            }

            // DATA RESTORATION & DEDUPLICATION:
            // 2.1 Update relating tables using the mapping (UUID -> Name/Slug)
            await queryRunner.query(`UPDATE "permissions_user_permissions" SET "permission_id" = p.name FROM "permissions_base_permissions" p WHERE "permissions_user_permissions"."permission_id" = p.id AND (p.id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' OR p.id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')`);
            await queryRunner.query(`UPDATE "permissions_request_permissions" SET "permission_id" = p.name FROM "permissions_base_permissions" p WHERE "permissions_request_permissions"."permission_id" = p.id AND (p.id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' OR p.id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')`);
            await queryRunner.query(`UPDATE "permissions_permission_positions" SET "permission_id" = p.name FROM "permissions_base_permissions" p WHERE "permissions_permission_positions"."permission_id" = p.id AND (p.id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' OR p.id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')`);
            await queryRunner.query(`UPDATE "permissions_group_permissions" SET "permission_id" = p.name FROM "permissions_base_permissions" p WHERE "permissions_group_permissions"."permission_id" = p.id AND (p.id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' OR p.id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$')`);

            // 2.2 Handle Duplicates in base table: Delete UUID entries that already have a Slug entry
            await queryRunner.query(`DELETE FROM "permissions_base_permissions" p1 WHERE (p1.id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' OR p1.id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$') AND EXISTS (SELECT 1 FROM "permissions_base_permissions" p2 WHERE p2.id = p1.name)`);

            // 2.3 Finally update the remaining UUIDs in the base table ID to their names (Slugs)
            await queryRunner.query(`UPDATE "permissions_base_permissions" SET "id" = "name" WHERE id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' OR id ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'`);

            // Revert ID type in relating tables to character varying
            await queryRunner.query(`ALTER TABLE "permissions_user_permissions" ALTER COLUMN "permission_id" TYPE character varying`);
            await queryRunner.query(`ALTER TABLE "permissions_request_permissions" ALTER COLUMN "permission_id" TYPE character varying`);
            await queryRunner.query(`ALTER TABLE "permissions_permission_positions" ALTER COLUMN "permission_id" TYPE character varying`);
            await queryRunner.query(`ALTER TABLE "permissions_group_permissions" ALTER COLUMN "permission_id" TYPE character varying`);

            // Restore FKs
            await queryRunner.query(`ALTER TABLE "permissions_user_permissions" ADD CONSTRAINT "FK_permissions_permission" FOREIGN KEY ("permission_id") REFERENCES "permissions_base_permissions"("id") ON DELETE CASCADE`);
            await queryRunner.query(`ALTER TABLE "permissions_request_permissions" ADD CONSTRAINT "FK_permissions_request_permission" FOREIGN KEY ("permission_id") REFERENCES "permissions_base_permissions"("id") ON DELETE CASCADE`);
            await queryRunner.query(`ALTER TABLE "permissions_permission_positions" ADD CONSTRAINT "FK_permissions_pos_perm" FOREIGN KEY ("permission_id") REFERENCES "permissions_base_permissions"("id") ON DELETE CASCADE`);
            await queryRunner.query(`ALTER TABLE "permissions_group_permissions" ADD CONSTRAINT "FK_permissions_group_permissions_permission" FOREIGN KEY ("permission_id") REFERENCES "permissions_base_permissions"("id") ON DELETE CASCADE`);
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "permissions_group_permissions" DROP CONSTRAINT IF EXISTS "FK_permissions_group_permissions_permission"`);
        await queryRunner.query(`ALTER TABLE "permissions_group_permissions" DROP CONSTRAINT IF EXISTS "FK_83555c94ed055870834b05ffe60"`);
        await queryRunner.query(`ALTER TABLE "permissions_group_permissions" DROP CONSTRAINT IF EXISTS "FK_permissions_group_permissions_group"`);
        await queryRunner.query(`ALTER TABLE "permissions_user_groups" DROP CONSTRAINT IF EXISTS "FK_permissions_user_groups_group"`);
        await queryRunner.query(`ALTER TABLE "permissions_user_groups" DROP CONSTRAINT IF EXISTS "FK_permissions_user_groups_user"`);

        await queryRunner.query(`DROP TABLE IF EXISTS "permissions_group_permissions"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "permissions_user_groups"`);
        await queryRunner.query(`DROP TABLE IF EXISTS "permissions_groups"`);
    }
}
