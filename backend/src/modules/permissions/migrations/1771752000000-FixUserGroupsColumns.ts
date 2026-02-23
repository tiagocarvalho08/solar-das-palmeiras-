import { MigrationInterface, QueryRunner } from "typeorm";

export class FixUserGroupsColumns1771752000000 implements MigrationInterface {
    name = 'FixUserGroupsColumns1771752000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add assigned_by column if it doesn't exist
        const hasAssignedBy = await queryRunner.query(`
            SELECT column_name 
            FROM information_schema.columns 
            WHERE table_name = 'permissions_user_groups' AND column_name = 'assigned_by'
        `);

        if (hasAssignedBy.length === 0) {
            await queryRunner.query(`ALTER TABLE "permissions_user_groups" ADD "assigned_by" character varying`);
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "permissions_user_groups" DROP COLUMN "assigned_by"`);
    }
}
