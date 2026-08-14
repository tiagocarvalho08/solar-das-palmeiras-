import { MigrationInterface, QueryRunner } from "typeorm";

export class AddGithubConfigTable1713124000000 implements MigrationInterface {
    name = 'AddGithubConfigTable1713124000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "dumont_github_config" (
                "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "url" character varying(255) NOT NULL,
                "base_branch" character varying(100) NOT NULL,
                "username" character varying(100) NOT NULL,
                "token" text NOT NULL,
                "author_name" character varying(255) NOT NULL,
                "author_email" character varying(255) NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_dumont_github_config" PRIMARY KEY ("id")
            )
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "dumont_github_config"`);
    }
}
