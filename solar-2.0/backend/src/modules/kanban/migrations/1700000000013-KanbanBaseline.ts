import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableUnique } from 'typeorm';

export class KanbanBaseline1700000000013 implements MigrationInterface {
    name = 'KanbanBaseline1700000000013';

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Limpeza prévia para garantir baseline limpo
        await queryRunner.query(`DROP TABLE IF EXISTS "kanban_lane_automations" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "kanban_card_comments" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "kanban_cards" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "kanban_card_types" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "kanban_lanes" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "kanban_sprints" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "kanban_squad_messages" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "kanban_squad_members" CASCADE`);
        await queryRunner.query(`DROP TABLE IF EXISTS "kanban_squads" CASCADE`);

        await queryRunner.query(`DROP TYPE IF EXISTS "public"."kanban_card_comments_type_enum"`);
        await queryRunner.query(`DROP TYPE IF EXISTS "public"."kanban_lane_automations_type_enum"`);

        // 1. kanban_squads
        await queryRunner.createTable(new Table({
            name: 'kanban_squads',
            columns: [
                { name: 'id', type: 'uuid', isPrimary: true, default: 'uuid_generate_v4()' },
                { name: 'created_at', type: 'timestamp', default: 'now()' },
                { name: 'updated_at', type: 'timestamp', default: 'now()' },
                { name: 'name', type: 'varchar', length: '255' },
                { name: 'objective', type: 'text', isNullable: true },
            ],
        }), true);

        // 2. kanban_squad_members
        await queryRunner.createTable(new Table({
            name: 'kanban_squad_members',
            columns: [
                { name: 'id', type: 'uuid', isPrimary: true, default: 'uuid_generate_v4()' },
                { name: 'created_at', type: 'timestamp', default: 'now()' },
                { name: 'updated_at', type: 'timestamp', default: 'now()' },
                { name: 'squad_id', type: 'uuid' },
                { name: 'user_id', type: 'uuid' },
                { name: 'last_read_chat_at', type: 'timestamp', isNullable: true },
            ],
        }), true);

        await queryRunner.createUniqueConstraint('kanban_squad_members', new TableUnique({
            name: 'UQ_kanban_squad_members_squad_user',
            columnNames: ['squad_id', 'user_id'],
        }));

        await queryRunner.createForeignKey('kanban_squad_members', new TableForeignKey({
            columnNames: ['squad_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'kanban_squads',
            onDelete: 'CASCADE',
        }));

        await queryRunner.createForeignKey('kanban_squad_members', new TableForeignKey({
            columnNames: ['user_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'users_users',
            onDelete: 'CASCADE',
        }));

        // 3. kanban_sprints
        await queryRunner.createTable(new Table({
            name: 'kanban_sprints',
            columns: [
                { name: 'id', type: 'uuid', isPrimary: true, default: 'uuid_generate_v4()' },
                { name: 'created_at', type: 'timestamp', default: 'now()' },
                { name: 'updated_at', type: 'timestamp', default: 'now()' },
                { name: 'name', type: 'varchar', length: '255' },
                { name: 'goal', type: 'text', isNullable: true },
                { name: 'start_date', type: 'date' },
                { name: 'end_date', type: 'date' },
                { name: 'is_active', type: 'boolean', default: false },
                { name: 'status', type: 'varchar', length: '20', default: "'open'" },
                { name: 'squad_id', type: 'uuid' },
            ],
        }), true);

        await queryRunner.createForeignKey('kanban_sprints', new TableForeignKey({
            columnNames: ['squad_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'kanban_squads',
            onDelete: 'CASCADE',
        }));

        // 4. kanban_lanes
        await queryRunner.createTable(new Table({
            name: 'kanban_lanes',
            columns: [
                { name: 'id', type: 'uuid', isPrimary: true, default: 'uuid_generate_v4()' },
                { name: 'created_at', type: 'timestamp', default: 'now()' },
                { name: 'updated_at', type: 'timestamp', default: 'now()' },
                { name: 'name', type: 'varchar', length: '255' },
                { name: 'order', type: 'int', default: 0 },
                { name: 'is_backlog', type: 'boolean', default: false },
                { name: 'sprint_id', type: 'uuid' },
            ],
        }), true);

        await queryRunner.createForeignKey('kanban_lanes', new TableForeignKey({
            columnNames: ['sprint_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'kanban_sprints',
            onDelete: 'CASCADE',
        }));

        // 5. kanban_card_types
        await queryRunner.createTable(new Table({
            name: 'kanban_card_types',
            columns: [
                { name: 'id', type: 'uuid', isPrimary: true, default: 'uuid_generate_v4()' },
                { name: 'created_at', type: 'timestamp', default: 'now()' },
                { name: 'updated_at', type: 'timestamp', default: 'now()' },
                { name: 'name', type: 'varchar', length: '100' },
                { name: 'color', type: 'varchar', length: '7' },
                { name: 'squad_id', type: 'uuid' },
            ],
        }), true);

        await queryRunner.createForeignKey('kanban_card_types', new TableForeignKey({
            columnNames: ['squad_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'kanban_squads',
            onDelete: 'CASCADE',
        }));

        // 6. kanban_cards
        await queryRunner.createTable(new Table({
            name: 'kanban_cards',
            columns: [
                { name: 'id', type: 'uuid', isPrimary: true, default: 'uuid_generate_v4()' },
                { name: 'created_at', type: 'timestamp', default: 'now()' },
                { name: 'updated_at', type: 'timestamp', default: 'now()' },
                { name: 'title', type: 'varchar', length: '255' },
                { name: 'description', type: 'text', isNullable: true },
                { name: 'target_date', type: 'timestamp', isNullable: true },
                { name: 'status', type: 'varchar', length: '50', default: "'TODO'" },
                { name: 'order', type: 'int', default: 0 },
                { name: 'points', type: 'int', default: 0 },
                { name: 'is_community', type: 'boolean', default: false },
                { name: 'completed_at', type: 'timestamp', isNullable: true },
                { name: 'lane_id', type: 'uuid' },
                { name: 'assignee_id', type: 'uuid', isNullable: true },
                { name: 'reporter_id', type: 'uuid' },
                { name: 'type_id', type: 'uuid', isNullable: true },
                { name: 'parent_id', type: 'uuid', isNullable: true },
            ],
        }), true);

        await queryRunner.createForeignKey('kanban_cards', new TableForeignKey({
            columnNames: ['lane_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'kanban_lanes',
            onDelete: 'CASCADE',
        }));

        await queryRunner.createForeignKey('kanban_cards', new TableForeignKey({
            columnNames: ['assignee_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'users_users',
            onDelete: 'SET NULL',
        }));

        await queryRunner.createForeignKey('kanban_cards', new TableForeignKey({
            columnNames: ['reporter_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'users_users',
            onDelete: 'NO ACTION',
        }));

        await queryRunner.createForeignKey('kanban_cards', new TableForeignKey({
            columnNames: ['type_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'kanban_card_types',
            onDelete: 'SET NULL',
        }));

        await queryRunner.createForeignKey('kanban_cards', new TableForeignKey({
            columnNames: ['parent_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'kanban_cards',
            onDelete: 'CASCADE',
        }));

        // 7. kanban_card_comments
        await queryRunner.query(`CREATE TYPE "public"."kanban_card_comments_type_enum" AS ENUM('PUBLIC', 'INTERNAL')`);
        await queryRunner.createTable(new Table({
            name: 'kanban_card_comments',
            columns: [
                { name: 'id', type: 'uuid', isPrimary: true, default: 'uuid_generate_v4()' },
                { name: 'created_at', type: 'timestamp', default: 'now()' },
                { name: 'updated_at', type: 'timestamp', default: 'now()' },
                { name: 'content', type: 'text' },
                { name: 'type', type: 'enum', enum: ['PUBLIC', 'INTERNAL'], default: "'PUBLIC'" },
                { name: 'card_id', type: 'uuid' },
                { name: 'author_id', type: 'uuid' },
            ],
        }), true);

        await queryRunner.createForeignKey('kanban_card_comments', new TableForeignKey({
            columnNames: ['card_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'kanban_cards',
            onDelete: 'CASCADE',
        }));

        await queryRunner.createForeignKey('kanban_card_comments', new TableForeignKey({
            columnNames: ['author_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'users_users',
            onDelete: 'NO ACTION',
        }));

        // 8. kanban_lane_automations
        await queryRunner.query(`CREATE TYPE "public"."kanban_lane_automations_type_enum" AS ENUM('STATUS_CHANGE', 'NOTIFICATION', 'AI_UPDATE')`);
        await queryRunner.createTable(new Table({
            name: 'kanban_lane_automations',
            columns: [
                { name: 'id', type: 'uuid', isPrimary: true, default: 'uuid_generate_v4()' },
                { name: 'created_at', type: 'timestamp', default: 'now()' },
                { name: 'updated_at', type: 'timestamp', default: 'now()' },
                { name: 'lane_id', type: 'uuid' },
                { name: 'type', type: 'enum', enum: ['STATUS_CHANGE', 'NOTIFICATION', 'AI_UPDATE'] },
                { name: 'config', type: 'jsonb' },
                { name: 'is_active', type: 'boolean', default: true },
            ],
        }), true);

        await queryRunner.createForeignKey('kanban_lane_automations', new TableForeignKey({
            columnNames: ['lane_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'kanban_lanes',
            onDelete: 'CASCADE',
        }));

        // 9. kanban_squad_messages
        await queryRunner.createTable(new Table({
            name: 'kanban_squad_messages',
            columns: [
                { name: 'id', type: 'uuid', isPrimary: true, default: 'uuid_generate_v4()' },
                { name: 'created_at', type: 'timestamp', default: 'now()' },
                { name: 'updated_at', type: 'timestamp', default: 'now()' },
                { name: 'content', type: 'text' },
                { name: 'squad_id', type: 'uuid' },
                { name: 'sprint_id', type: 'uuid', isNullable: true },
                { name: 'author_id', type: 'uuid' },
                { name: 'parent_message_id', type: 'uuid', isNullable: true },
            ],
        }), true);

        await queryRunner.createForeignKey('kanban_squad_messages', new TableForeignKey({
            columnNames: ['squad_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'kanban_squads',
            onDelete: 'CASCADE',
        }));

        await queryRunner.createForeignKey('kanban_squad_messages', new TableForeignKey({
            columnNames: ['sprint_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'kanban_sprints',
            onDelete: 'CASCADE',
        }));

        await queryRunner.createForeignKey('kanban_squad_messages', new TableForeignKey({
            columnNames: ['author_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'users_users',
            onDelete: 'NO ACTION',
        }));

        await queryRunner.createForeignKey('kanban_squad_messages', new TableForeignKey({
            columnNames: ['parent_message_id'],
            referencedColumnNames: ['id'],
            referencedTableName: 'kanban_squad_messages',
            onDelete: 'CASCADE',
        }));
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }
}
