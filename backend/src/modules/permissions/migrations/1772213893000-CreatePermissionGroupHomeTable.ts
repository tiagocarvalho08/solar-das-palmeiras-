import { MigrationInterface, QueryRunner } from "typeorm";

export class CreatePermissionGroupHomeTable1772213893000 implements MigrationInterface {
    name = 'CreatePermissionGroupHomeTable1772213893000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "permissions_group_home" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                "group_id" uuid NOT NULL,
                "home_path" character varying NOT NULL,
                "priority" integer NOT NULL DEFAULT 0,
                CONSTRAINT "PK_permissions_group_home_id" PRIMARY KEY ("id")
            )
        `);

        await queryRunner.query(`
            ALTER TABLE "permissions_group_home" 
            ADD CONSTRAINT "FK_permissions_group_home_group" 
            FOREIGN KEY ("group_id") REFERENCES "permissions_groups"("id") ON DELETE CASCADE
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "permissions_group_home" DROP CONSTRAINT "FK_permissions_group_home_group"`);
        await queryRunner.query(`DROP TABLE "permissions_group_home"`);
    }
}
