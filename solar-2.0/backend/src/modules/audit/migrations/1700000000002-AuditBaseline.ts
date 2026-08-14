import { MigrationInterface, QueryRunner } from "typeorm";

export class AuditBaseline1700000000002 implements MigrationInterface {
    name = 'AuditBaseline1700000000002'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Limpeza CASCADE para subida limpa
        await queryRunner.query(`DROP TABLE IF EXISTS "audit_entry_field" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "audit_entry" CASCADE`);

        await queryRunner.query(`CREATE TABLE "audit_entry" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "entry_type" character varying(50) NOT NULL, 
            "table_name" character varying(100), 
            "record_id" character varying(100), 
            "operation" character varying(100) NOT NULL, 
            "timestamp_utc" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), 
            "user_id" character varying(100), 
            "user_name" character varying(255), 
            "user_email" character varying(255), 
            "module_name" character varying(100), 
            "correlation_id" character varying(100), 
            "detail" jsonb, 
            CONSTRAINT "PK_audit_entry_id" PRIMARY KEY ("id")
        )`);

        await queryRunner.query(`CREATE INDEX "IDX_audit_entry_type" ON "audit_entry" ("entry_type")`);
        await queryRunner.query(`CREATE INDEX "IDX_audit_table_name" ON "audit_entry" ("table_name")`);
        await queryRunner.query(`CREATE INDEX "IDX_audit_record_id" ON "audit_entry" ("record_id")`);
        await queryRunner.query(`CREATE INDEX "IDX_audit_operation" ON "audit_entry" ("operation")`);
        await queryRunner.query(`CREATE INDEX "IDX_audit_timestamp" ON "audit_entry" ("timestamp_utc")`);

        await queryRunner.query(`CREATE TABLE "audit_entry_field" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "audit_entry_id" uuid NOT NULL, 
            "field_name" character varying(100) NOT NULL, 
            "old_value" jsonb, 
            "new_value" jsonb, 
            CONSTRAINT "PK_audit_entry_field_id" PRIMARY KEY ("id")
        )`);

        await queryRunner.query(`ALTER TABLE "audit_entry_field" ADD CONSTRAINT "FK_audit_entry_field_entry" FOREIGN KEY ("audit_entry_id") REFERENCES "audit_entry"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }
}
