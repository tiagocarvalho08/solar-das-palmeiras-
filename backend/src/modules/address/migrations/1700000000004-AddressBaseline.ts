import { MigrationInterface, QueryRunner } from "typeorm";

export class AddressBaseline1700000000004 implements MigrationInterface {
    name = 'AddressBaseline1700000000004'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Limpeza CASCADE para subida limpa
        await queryRunner.query(`DROP TABLE IF EXISTS "addresses" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "address_master" CASCADE`);

        await queryRunner.query(`CREATE TABLE "address_master" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "cep" character varying(20) NOT NULL, 
            "logradouro" character varying(255) NOT NULL, 
            "bairro" character varying(255) NOT NULL, 
            "cidade" character varying(255) NOT NULL, 
            "estado" character varying(50) NOT NULL, 
            "pais" character varying(100) NOT NULL DEFAULT 'Brasil', 
            "ativo" boolean NOT NULL DEFAULT true, 
            "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(), 
            CONSTRAINT "PK_address_master_id" PRIMARY KEY ("id")
        )`);

        await queryRunner.query(`CREATE INDEX "IDX_address_master_cep" ON "address_master" ("cep")`);

        await queryRunner.query(`CREATE TABLE "addresses" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "address_master_id" uuid NOT NULL, 
            "numero" character varying(20) NOT NULL, 
            "complemento" character varying(255), 
            "apelido" character varying(100), 
            "ativo" boolean NOT NULL DEFAULT true, 
            "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(), 
            CONSTRAINT "PK_addresses_id" PRIMARY KEY ("id")
        )`);

        await queryRunner.query(`ALTER TABLE "addresses" ADD CONSTRAINT "FK_addresses_master" FOREIGN KEY ("address_master_id") REFERENCES "address_master"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }
}
