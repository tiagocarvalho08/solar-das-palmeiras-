import { MigrationInterface, QueryRunner, Table, TableForeignKey } from 'typeorm';

export class CreateKanbanCardsAndCommentsTables1767800150000 implements MigrationInterface {
    name = 'CreateKanbanCardsAndCommentsTables1767800150000';

    public async up(queryRunner: QueryRunner): Promise<void> {
        // 1. kanban_cards
        await queryRunner.createTable(
            new Table({
                name: 'kanban_cards',
                columns: [
                    {
                        name: 'id',
                        type: 'uuid',
                        isPrimary: true,
                        generationStrategy: 'uuid',
                        default: 'uuid_generate_v4()',
                    },
                    {
                        name: 'created_at',
                        type: 'timestamp',
                        default: 'now()',
                    },
                    {
                        name: 'updated_at',
                        type: 'timestamp',
                        default: 'now()',
                    },
                    {
                        name: 'title',
                        type: 'varchar',
                        length: '255',
                    },
                    {
                        name: 'description',
                        type: 'text',
                        isNullable: true,
                    },
                    {
                        name: 'target_date',
                        type: 'timestamp',
                        isNullable: true,
                    },
                    {
                        name: 'status',
                        type: 'varchar',
                        length: '50',
                        default: "'TODO'",
                    },
                    {
                        name: 'order',
                        type: 'int',
                        default: 0,
                    },
                    {
                        name: 'points',
                        type: 'int',
                        default: 0,
                    },
                    {
                        name: 'is_community',
                        type: 'boolean',
                        default: false,
                    },
                    {
                        name: 'lane_id',
                        type: 'uuid',
                    },
                    {
                        name: 'assignee_id',
                        type: 'uuid',
                        isNullable: true,
                    },
                    {
                        name: 'reporter_id',
                        type: 'uuid',
                    },
                ],
            }),
            true,
        );

        await queryRunner.createForeignKey(
            'kanban_cards',
            new TableForeignKey({
                name: 'FK_kanban_cards_lane',
                columnNames: ['lane_id'],
                referencedTableName: 'kanban_lanes',
                referencedColumnNames: ['id'],
                onDelete: 'CASCADE',
            }),
        );

        await queryRunner.createForeignKey(
            'kanban_cards',
            new TableForeignKey({
                name: 'FK_kanban_cards_assignee',
                columnNames: ['assignee_id'],
                referencedTableName: 'users',
                referencedColumnNames: ['id'],
                onDelete: 'SET NULL',
            }),
        );

        await queryRunner.createForeignKey(
            'kanban_cards',
            new TableForeignKey({
                name: 'FK_kanban_cards_reporter',
                columnNames: ['reporter_id'],
                referencedTableName: 'users',
                referencedColumnNames: ['id'],
                onDelete: 'NO ACTION',
            }),
        );

        // 2. kanban_card_comments
        await queryRunner.query(`CREATE TYPE "public"."kanban_card_comments_type_enum" AS ENUM('PUBLIC', 'INTERNAL')`);

        await queryRunner.createTable(
            new Table({
                name: 'kanban_card_comments',
                columns: [
                    {
                        name: 'id',
                        type: 'uuid',
                        isPrimary: true,
                        generationStrategy: 'uuid',
                        default: 'uuid_generate_v4()',
                    },
                    {
                        name: 'created_at',
                        type: 'timestamp',
                        default: 'now()',
                    },
                    {
                        name: 'updated_at',
                        type: 'timestamp',
                        default: 'now()',
                    },
                    {
                        name: 'content',
                        type: 'text',
                    },
                    {
                        name: 'type',
                        type: 'enum',
                        enum: ['PUBLIC', 'INTERNAL'],
                        default: "'PUBLIC'",
                    },
                    {
                        name: 'card_id',
                        type: 'uuid',
                    },
                    {
                        name: 'author_id',
                        type: 'uuid',
                    },
                ],
            }),
            true,
        );

        await queryRunner.createForeignKey(
            'kanban_card_comments',
            new TableForeignKey({
                name: 'FK_kanban_card_comments_card',
                columnNames: ['card_id'],
                referencedTableName: 'kanban_cards',
                referencedColumnNames: ['id'],
                onDelete: 'CASCADE',
            }),
        );

        await queryRunner.createForeignKey(
            'kanban_card_comments',
            new TableForeignKey({
                name: 'FK_kanban_card_comments_author',
                columnNames: ['author_id'],
                referencedTableName: 'users',
                referencedColumnNames: ['id'],
                onDelete: 'NO ACTION',
            }),
        );

        // 3. kanban_lane_automations
        await queryRunner.query(`CREATE TYPE "public"."kanban_lane_automations_type_enum" AS ENUM('STATUS_CHANGE', 'NOTIFICATION', 'AI_UPDATE')`);

        await queryRunner.createTable(
            new Table({
                name: 'kanban_lane_automations',
                columns: [
                    {
                        name: 'id',
                        type: 'uuid',
                        isPrimary: true,
                        generationStrategy: 'uuid',
                        default: 'uuid_generate_v4()',
                    },
                    {
                        name: 'created_at',
                        type: 'timestamp',
                        default: 'now()',
                    },
                    {
                        name: 'updated_at',
                        type: 'timestamp',
                        default: 'now()',
                    },
                    {
                        name: 'lane_id',
                        type: 'uuid',
                    },
                    {
                        name: 'type',
                        type: 'enum',
                        enum: ['STATUS_CHANGE', 'NOTIFICATION', 'AI_UPDATE'],
                        default: "'STATUS_CHANGE'",
                    },
                    {
                        name: 'config',
                        type: 'jsonb',
                    },
                    {
                        name: 'is_active',
                        type: 'boolean',
                        default: true,
                    },
                ],
            }),
            true,
        );

        await queryRunner.createForeignKey(
            'kanban_lane_automations',
            new TableForeignKey({
                name: 'FK_kanban_lane_automations_lane',
                columnNames: ['lane_id'],
                referencedTableName: 'kanban_lanes',
                referencedColumnNames: ['id'],
                onDelete: 'CASCADE',
            }),
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropTable('kanban_lane_automations', true);
        await queryRunner.query(`DROP TYPE IF EXISTS "public"."kanban_lane_automations_type_enum"`);

        await queryRunner.dropTable('kanban_card_comments', true);
        await queryRunner.query(`DROP TYPE IF EXISTS "public"."kanban_card_comments_type_enum"`);

        await queryRunner.dropTable('kanban_cards', true);
    }
}
