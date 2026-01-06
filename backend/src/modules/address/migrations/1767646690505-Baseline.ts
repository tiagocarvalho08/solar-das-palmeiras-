import { MigrationInterface, QueryRunner } from "typeorm";

export class Baseline1767646690505 implements MigrationInterface {
    name = 'Baseline1767646690505'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "address_master" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "cep" character varying(20) NOT NULL, "logradouro" character varying(255) NOT NULL, "bairro" character varying(255) NOT NULL, "cidade" character varying(255) NOT NULL, "estado" character varying(50) NOT NULL, "pais" character varying(100) NOT NULL DEFAULT 'Brasil', "ativo" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_82b5c68322c815453e8bf1a1ebc" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_6b38a8235725c039b91de9e174" ON "address_master" ("cep") `);
        await queryRunner.query(`CREATE TABLE "addresses" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "address_master_id" uuid NOT NULL, "numero" character varying(20) NOT NULL, "complemento" character varying(255), "apelido" character varying(100), "ativo" boolean NOT NULL DEFAULT true, "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT "PK_745d8f43d3af10ab8247465e450" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "addresses" ADD CONSTRAINT "FK_49a2d062503f2cea44fc128b003" FOREIGN KEY ("address_master_id") REFERENCES "address_master"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "addresses" DROP CONSTRAINT "FK_49a2d062503f2cea44fc128b003"`);
        await queryRunner.query(`DROP TABLE "addresses"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_6b38a8235725c039b91de9e174"`);
        await queryRunner.query(`DROP TABLE "address_master"`);
    }

}
