import { MigrationInterface, QueryRunner } from "typeorm";

export class UpdatePortalFieldEnum1772150000000 implements MigrationInterface {
    name = 'UpdatePortalFieldEnum1772150000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            DO $$
            BEGIN
                IF NOT EXISTS (SELECT 1 FROM pg_type t
                               JOIN pg_enum e ON t.oid = e.enumtypid
                               WHERE t.typname = 'fields_portal__field_type_enum' AND e.enumlabel = 'FONT') THEN
                    ALTER TYPE fields_portal__field_type_enum ADD VALUE 'FONT';
                END IF;
                IF NOT EXISTS (SELECT 1 FROM pg_type t
                               JOIN pg_enum e ON t.oid = e.enumtypid
                               WHERE t.typname = 'fields_portal__field_type_enum' AND e.enumlabel = 'JSON') THEN
                    ALTER TYPE fields_portal__field_type_enum ADD VALUE 'JSON';
                END IF;
                IF NOT EXISTS (SELECT 1 FROM pg_type t
                               JOIN pg_enum e ON t.oid = e.enumtypid
                               WHERE t.typname = 'fields_portal__field_type_enum' AND e.enumlabel = 'BOOLEAN') THEN
                    ALTER TYPE fields_portal__field_type_enum ADD VALUE 'BOOLEAN';
                END IF;
                IF NOT EXISTS (SELECT 1 FROM pg_type t
                               JOIN pg_enum e ON t.oid = e.enumtypid
                               WHERE t.typname = 'fields_portal__field_type_enum' AND e.enumlabel = 'COLOR') THEN
                    ALTER TYPE fields_portal__field_type_enum ADD VALUE 'COLOR';
                END IF;
                IF NOT EXISTS (SELECT 1 FROM pg_type t
                               JOIN pg_enum e ON t.oid = e.enumtypid
                               WHERE t.typname = 'fields_portal__field_type_enum' AND e.enumlabel = 'ROUTE') THEN
                    ALTER TYPE fields_portal__field_type_enum ADD VALUE 'ROUTE';
                END IF;
            END
            $$;
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Postgres does not support removing values from ENUM types easily without dropping and recreating the type.
        // As this is a baseline/progressive migration, down implementation is left empty.
    }
}
