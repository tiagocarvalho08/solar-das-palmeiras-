import { MigrationInterface, QueryRunner } from "typeorm";

export class AddSwaggerUrlToModuleApi1767876560893 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "module_apis" ADD COLUMN "swagger_url" text`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "module_apis" DROP COLUMN "swagger_url"`);
    }

}
