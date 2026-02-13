import { MigrationInterface, QueryRunner, Table, TableForeignKey } from 'typeorm';

export class CreateKanbanSprintsAndLanesTables1767800100000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // Criar tabela kanban_sprints
        await queryRunner.createTable(
            new Table({
                name: 'kanban_sprints',
                columns: [
                    {
                        name: 'id',
                        type: 'uuid',
                        isPrimary: true,
                        generationStrategy: 'uuid',
                        default: 'uuid_generate_v4()',
                    },
                    {
                        name: 'name',
                        type: 'varchar',
                        length: '255',
                    },
                    {
                        name: 'goal',
                        type: 'text',
                        isNullable: true,
                    },
                    {
                        name: 'start_date',
                        type: 'date',
                    },
                    {
                        name: 'end_date',
                        type: 'date',
                    },
                    {
                        name: 'is_active',
                        type: 'boolean',
                        default: false,
                    },
                    {
                        name: 'squad_id',
                        type: 'uuid',
                    },
                    {
                        name: 'created_at',
                        type: 'timestamp',
                        default: 'CURRENT_TIMESTAMP',
                    },
                    {
                        name: 'updated_at',
                        type: 'timestamp',
                        default: 'CURRENT_TIMESTAMP',
                    },
                ],
            }),
            true,
        );

        await queryRunner.createForeignKey(
            'kanban_sprints',
            new TableForeignKey({
                columnNames: ['squad_id'],
                referencedColumnNames: ['id'],
                referencedTableName: 'kanban_squads',
                onDelete: 'CASCADE',
            }),
        );

        // Criar tabela kanban_lanes
        await queryRunner.createTable(
            new Table({
                name: 'kanban_lanes',
                columns: [
                    {
                        name: 'id',
                        type: 'uuid',
                        isPrimary: true,
                        generationStrategy: 'uuid',
                        default: 'uuid_generate_v4()',
                    },
                    {
                        name: 'name',
                        type: 'varchar',
                        length: '255',
                    },
                    {
                        name: 'order',
                        type: 'int',
                        default: 0,
                    },
                    {
                        name: 'is_backlog',
                        type: 'boolean',
                        default: false,
                    },
                    {
                        name: 'sprint_id',
                        type: 'uuid',
                    },
                    {
                        name: 'created_at',
                        type: 'timestamp',
                        default: 'CURRENT_TIMESTAMP',
                    },
                    {
                        name: 'updated_at',
                        type: 'timestamp',
                        default: 'CURRENT_TIMESTAMP',
                    },
                ],
            }),
            true,
        );

        await queryRunner.createForeignKey(
            'kanban_lanes',
            new TableForeignKey({
                columnNames: ['sprint_id'],
                referencedColumnNames: ['id'],
                referencedTableName: 'kanban_sprints',
                onDelete: 'CASCADE',
            }),
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        const lanesTable = await queryRunner.getTable('kanban_lanes');
        if (lanesTable) {
            const lanesFk = lanesTable.foreignKeys.find(fk => fk.columnNames.indexOf('sprint_id') !== -1);
            if (lanesFk) await queryRunner.dropForeignKey('kanban_lanes', lanesFk);
        }
        await queryRunner.dropTable('kanban_lanes', true);

        const sprintsTable = await queryRunner.getTable('kanban_sprints');
        if (sprintsTable) {
            const sprintsFk = sprintsTable.foreignKeys.find(fk => fk.columnNames.indexOf('squad_id') !== -1);
            if (sprintsFk) await queryRunner.dropForeignKey('kanban_sprints', sprintsFk);
        }
        await queryRunner.dropTable('kanban_sprints', true);
    }
}
