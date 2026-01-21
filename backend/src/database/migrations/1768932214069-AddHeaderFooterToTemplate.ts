import { MigrationInterface, QueryRunner } from "typeorm";

export class AddHeaderFooterToTemplate1768932214069 implements MigrationInterface {
    name = 'AddHeaderFooterToTemplate1768932214069'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "email_templates" ADD "header_id" uuid`);
        await queryRunner.query(`ALTER TABLE "email_templates" ADD "footer_id" uuid`);
        await queryRunner.query(`ALTER TABLE "email_templates" ADD CONSTRAINT "FK_2558b5686bc5f45a3841c0f232a" FOREIGN KEY ("header_id") REFERENCES "email_headers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "email_templates" ADD CONSTRAINT "FK_f7866cd650f5cdd82bba2bb8a53" FOREIGN KEY ("footer_id") REFERENCES "email_footers"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "email_templates" DROP CONSTRAINT "FK_f7866cd650f5cdd82bba2bb8a53"`);
        await queryRunner.query(`ALTER TABLE "email_templates" DROP CONSTRAINT "FK_2558b5686bc5f45a3841c0f232a"`);
        await queryRunner.query(`ALTER TABLE "email_templates" DROP COLUMN "footer_id"`);
        await queryRunner.query(`ALTER TABLE "email_templates" DROP COLUMN "header_id"`);
    }

}
