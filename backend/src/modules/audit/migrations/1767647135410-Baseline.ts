import { MigrationInterface, QueryRunner } from "typeorm";

export class Baseline1767647135410 implements MigrationInterface {
    name = 'Baseline1767647135410'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "audit_entry" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "entry_type" character varying(50) NOT NULL, "table_name" character varying(100), "record_id" character varying(100), "operation" character varying(100) NOT NULL, "timestamp_utc" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "user_id" character varying(100), "user_name" character varying(255), "user_email" character varying(255), "module_name" character varying(100), "correlation_id" character varying(100), "detail" jsonb, CONSTRAINT "PK_58a130a4b9da189f46ba2a01801" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_2d33996f29a8606353ed9b0e77" ON "audit_entry" ("entry_type") `);
        await queryRunner.query(`CREATE INDEX "IDX_82ad679b4742ffdf287c0e2ada" ON "audit_entry" ("table_name") `);
        await queryRunner.query(`CREATE INDEX "IDX_b07c6d0478537647c1a0d9cef0" ON "audit_entry" ("record_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_5d987014df964fe6ae02b9ee63" ON "audit_entry" ("operation") `);
        await queryRunner.query(`CREATE INDEX "IDX_7234515583f47ad7fbd2f15ab7" ON "audit_entry" ("timestamp_utc") `);
        await queryRunner.query(`CREATE TABLE "audit_entry_field" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "audit_entry_id" uuid NOT NULL, "field_name" character varying(100) NOT NULL, "old_value" jsonb, "new_value" jsonb, CONSTRAINT "PK_0a657ee8c2f35c11e12131b96a7" PRIMARY KEY ("id"))`);
        await queryRunner.query(`ALTER TABLE "audit_entry_field" ADD CONSTRAINT "FK_e2688f036a0e6335b2efb3b829a" FOREIGN KEY ("audit_entry_id") REFERENCES "audit_entry"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "audit_entry_field" DROP CONSTRAINT "FK_e2688f036a0e6335b2efb3b829a"`);
        await queryRunner.query(`DROP TABLE "audit_entry_field"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_7234515583f47ad7fbd2f15ab7"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_5d987014df964fe6ae02b9ee63"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_b07c6d0478537647c1a0d9cef0"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_82ad679b4742ffdf287c0e2ada"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_2d33996f29a8606353ed9b0e77"`);
        await queryRunner.query(`DROP TABLE "audit_entry"`);
    }

}
