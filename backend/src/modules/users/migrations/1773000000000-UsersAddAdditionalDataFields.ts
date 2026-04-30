import { MigrationInterface, QueryRunner } from 'typeorm';

export class UsersAddAdditionalDataFields1773000000000 implements MigrationInterface {
    name = 'UsersAddAdditionalDataFields1773000000000';

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add new columns to users_users table
        await queryRunner.query(`ALTER TABLE "users_users" ADD "gender" character varying(20)`);
        await queryRunner.query(`ALTER TABLE "users_users" ADD "shirt_size" character varying(10)`);
        await queryRunner.query(`ALTER TABLE "users_users" ADD "marital_status" character varying(30)`);

        // Create users_dependents table
        await queryRunner.query(`
            CREATE TABLE "users_dependents" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "created_at" TIMESTAMP NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
                "name" character varying(255) NOT NULL,
                "date_of_birth" date NOT NULL,
                "user_id" uuid NOT NULL,
                CONSTRAINT "PK_users_dependents" PRIMARY KEY ("id")
            )
        `);

        // Add foreign key
        await queryRunner.query(`
            ALTER TABLE "users_dependents"
            ADD CONSTRAINT "FK_users_dependents_user_id"
            FOREIGN KEY ("user_id") REFERENCES "users_users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Constraints
        await queryRunner.query(`ALTER TABLE "users_dependents" DROP CONSTRAINT "FK_users_dependents_user_id"`);

        // Drop table
        await queryRunner.query(`DROP TABLE "users_dependents"`);

        // Drop columns
        await queryRunner.query(`ALTER TABLE "users_users" DROP COLUMN "marital_status"`);
        await queryRunner.query(`ALTER TABLE "users_users" DROP COLUMN "shirt_size"`);
        await queryRunner.query(`ALTER TABLE "users_users" DROP COLUMN "gender"`);
    }
}
