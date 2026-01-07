import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateModuleReleases1767817115772 implements MigrationInterface {
    name = 'CreateModuleReleases1767817115772'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "module_releases" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "moduleId" uuid NOT NULL, "version" character varying NOT NULL, "notes" text NOT NULL, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_d24e654b87ffa601ef9f0dd230b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "module_releases" ADD CONSTRAINT "FK_fdf1f4e22e7683b8514dd753c13" FOREIGN KEY ("moduleId") REFERENCES "modules"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "module_releases" DROP CONSTRAINT "FK_fdf1f4e22e7683b8514dd753c13"`);
        await queryRunner.query(`DROP TABLE "module_releases"`);
    }

}
