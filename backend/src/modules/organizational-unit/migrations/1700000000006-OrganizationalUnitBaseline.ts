import { MigrationInterface, QueryRunner } from "typeorm";

export class OrganizationalUnitBaseline1700000000006 implements MigrationInterface {
    name = 'OrganizationalUnitBaseline1700000000006'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Limpeza CASCADE para subida limpa
        await queryRunner.query(`DROP TABLE IF EXISTS "organizational_units_addresses" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "organizational_units_manager_histories" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "organizational_units_base" CASCADE`);

        await queryRunner.query(`CREATE TABLE "organizational_units_base" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "code" character varying(20) NOT NULL,
            "name" character varying(255) NOT NULL,
            "acronym" character varying(20) NOT NULL,
            "description" character varying(1000),
            "start_date" date NOT NULL,
            "end_date" date,
            "cost_center_id" uuid,
            "parent_id" uuid,
            "manager_id" uuid,
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "PK_organizational_units_id" PRIMARY KEY ("id"),
            CONSTRAINT "UQ_organizational_units_code" UNIQUE ("code")
        )`);

        await queryRunner.query(`CREATE TABLE "organizational_units_addresses" (
            "organizational_unit_id" uuid NOT NULL,
            "address_id" uuid NOT NULL,
            CONSTRAINT "PK_organizational_units_addresses" PRIMARY KEY ("organizational_unit_id", "address_id")
        )`);

        await queryRunner.query(`CREATE TABLE "organizational_units_manager_histories" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "organizational_unit_id" uuid NOT NULL,
            "manager_id" uuid NOT NULL,
            "start_date" TIMESTAMP NOT NULL,
            "end_date" TIMESTAMP,
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            CONSTRAINT "PK_organizational_units_manager_histories_id" PRIMARY KEY ("id")
        )`);

        await queryRunner.query(`CREATE INDEX "IDX_organizational_units_code" ON "organizational_units_base" ("code")`);
        await queryRunner.query(`CREATE INDEX "IDX_organizational_units_name" ON "organizational_units_base" ("name")`);
        await queryRunner.query(`CREATE INDEX "IDX_organizational_units_acronym" ON "organizational_units_base" ("acronym")`);

        // Foreign Keys que NÃO dependem de Users (que ainda não foi criado)
        await queryRunner.query(`ALTER TABLE "organizational_units_base" ADD CONSTRAINT "FK_org_units_cost_center" FOREIGN KEY ("cost_center_id") REFERENCES "cost_centers_base"("id") ON DELETE SET NULL`);
        await queryRunner.query(`ALTER TABLE "organizational_units_base" ADD CONSTRAINT "FK_org_units_parent" FOREIGN KEY ("parent_id") REFERENCES "organizational_units_base"("id") ON DELETE SET NULL`);
        await queryRunner.query(`ALTER TABLE "organizational_units_addresses" ADD CONSTRAINT "FK_org_unit_addresses_unit" FOREIGN KEY ("organizational_unit_id") REFERENCES "organizational_units_base"("id") ON DELETE CASCADE`);
        await queryRunner.query(`ALTER TABLE "organizational_units_addresses" ADD CONSTRAINT "FK_org_unit_addresses_address" FOREIGN KEY ("address_id") REFERENCES "address_master"("id") ON DELETE CASCADE`);
        await queryRunner.query(`ALTER TABLE "organizational_units_manager_histories" ADD CONSTRAINT "FK_org_units_history_unit" FOREIGN KEY ("organizational_unit_id") REFERENCES "organizational_units_base"("id") ON DELETE CASCADE`);

        // NOTA: FKs de manager_id para users_users e manager_id em histories serão criadas na consolidacao final (1700...090)
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }
}
