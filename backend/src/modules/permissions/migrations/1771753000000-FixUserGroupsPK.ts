import { MigrationInterface, QueryRunner } from "typeorm";

export class FixUserGroupsPK1771753000000 implements MigrationInterface {
    name = 'FixUserGroupsPK1771753000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // 1. Check for 'id' column
        const hasId = await queryRunner.query(`
            SELECT column_name FROM information_schema.columns 
            WHERE table_name = 'permissions_user_groups' AND column_name = 'id'
        `);

        if (hasId.length === 0) {
            // Drop old composite PK if it exists
            await queryRunner.query(`ALTER TABLE "permissions_user_groups" DROP CONSTRAINT IF EXISTS "PK_permissions_user_groups_id"`);
            await queryRunner.query(`ALTER TABLE "permissions_user_groups" DROP CONSTRAINT IF EXISTS "PK_6ac8b303cfdb69094e32f84c262"`);
            await queryRunner.query(`ALTER TABLE "permissions_user_groups" DROP CONSTRAINT IF EXISTS "PK_user_groups"`);

            // Add ID column
            await queryRunner.query(`ALTER TABLE "permissions_user_groups" ADD "id" uuid NOT NULL DEFAULT uuid_generate_v4()`);
            await queryRunner.query(`ALTER TABLE "permissions_user_groups" ADD CONSTRAINT "PK_permissions_user_groups_id" PRIMARY KEY ("id")`);
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // This is a complex revert, usually not needed for fix migrations
        await queryRunner.query(`ALTER TABLE "permissions_user_groups" DROP CONSTRAINT IF EXISTS "PK_permissions_user_groups_id"`);
        await queryRunner.query(`ALTER TABLE "permissions_user_groups" DROP COLUMN IF EXISTS "id"`);
        await queryRunner.query(`ALTER TABLE "permissions_user_groups" ADD CONSTRAINT "PK_user_groups" PRIMARY KEY ("user_id", "group_id")`);
    }
}
