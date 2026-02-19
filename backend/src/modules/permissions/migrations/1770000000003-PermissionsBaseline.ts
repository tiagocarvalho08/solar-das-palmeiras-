import { MigrationInterface, QueryRunner } from "typeorm";

export class PermissionsBaseline1770000000003 implements MigrationInterface {
    name = 'PermissionsBaseline1770000000003'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // 1. Rename existing tables if they exist
        const tablesToRename = [
            { old: 'permissions', new: 'permissions_base_permissions' },
            { old: 'permission_positions', new: 'permissions_permission_positions' },
            { old: 'user_permissions', new: 'permissions_user_permissions' },
            { old: 'permission_requests', new: 'permissions_request_permissions' },
            { old: 'permission_settings', new: 'permissions_settings' }
        ];

        for (const table of tablesToRename) {
            const check = await queryRunner.query(`SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = '${table.old}')`);
            if (check[0].exists) {
                const checkNew = await queryRunner.query(`SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = '${table.new}')`);
                if (!checkNew[0].exists) {
                    await queryRunner.query(`ALTER TABLE "${table.old}" RENAME TO "${table.new}"`);
                }
            }
        }

        // 2. Ensure permissions_base_permissions has correct structure
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "permissions_base_permissions" (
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

        // 3. Ensure permissions_settings has correct structure
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "permissions_settings" (
            "key" character varying NOT NULL,
            "value" text,
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            CONSTRAINT "PK_permissions_settings_id" PRIMARY KEY ("id"),
            CONSTRAINT "UQ_permissions_settings_key" UNIQUE ("key")
        )`);

        // 4. Ensure permissions_user_permissions has correct structure
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "permissions_user_permissions" (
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

        // 5. Enum type for status
        await queryRunner.query(`DO $$ BEGIN IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'permission_requests_status_enum') THEN CREATE TYPE "public"."permission_requests_status_enum" AS ENUM('PENDING', 'APPROVED', 'DENIED', 'EXPIRED'); END IF; END $$;`);

        // 6. Ensure permissions_request_permissions has correct structure
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "permissions_request_permissions" (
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

        // 7. Ensure permissions_permission_positions has correct structure
        await queryRunner.query(`CREATE TABLE IF NOT EXISTS "permissions_permission_positions" (
            "permission_id" character varying NOT NULL,
            "position_id" uuid NOT NULL,
            CONSTRAINT "PK_permissions_permission_positions" PRIMARY KEY ("permission_id", "position_id")
        )`);

        // 8. Add Foreign Keys (best effort)
        const fkConfigs = [
            { table: 'permissions_base_permissions', name: 'FK_permissions_responsible_unit', column: 'responsible_unit_id', ref: 'organizational_units' },
            { table: 'permissions_user_permissions', name: 'FK_permissions_user', column: 'user_id', ref: 'users' },
            { table: 'permissions_user_permissions', name: 'FK_permissions_permission', column: 'permission_id', ref: 'permissions_base_permissions' },
            { table: 'permissions_user_permissions', name: 'FK_permissions_granted_by', column: 'granted_by_user_id', ref: 'users' },
            { table: 'permissions_request_permissions', name: 'FK_permissions_request_user', column: 'user_id', ref: 'users' },
            { table: 'permissions_request_permissions', name: 'FK_permissions_request_permission', column: 'permission_id', ref: 'permissions_base_permissions' },
            { table: 'permissions_request_permissions', name: 'FK_permissions_request_approver', column: 'approver_user_id', ref: 'users' }
        ];

        for (const fk of fkConfigs) {
            const check = await queryRunner.query(`
                SELECT EXISTS (
                    SELECT 1 FROM information_schema.table_constraints 
                    WHERE constraint_name = '${fk.name}' 
                    AND table_name = '${fk.table}'
                )
            `);
            if (!check[0].exists) {
                // Check if target table exists (best effort)
                const targetCheck = await queryRunner.query(`SELECT EXISTS (SELECT FROM information_schema.tables WHERE table_name = '${fk.ref}')`);
                if (targetCheck[0].exists) {
                    await queryRunner.query(`ALTER TABLE "${fk.table}" ADD CONSTRAINT "${fk.name}" FOREIGN KEY ("${fk.column}") REFERENCES "${fk.ref}"("id") ON DELETE CASCADE`);
                }
            }
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }
}
