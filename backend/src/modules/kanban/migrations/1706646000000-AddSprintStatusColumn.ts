import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddSprintStatusColumn1706646000000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.addColumn(
            'kanban_sprints',
            new TableColumn({
                name: 'status',
                type: 'varchar',
                length: '20',
                default: "'open'",
            }),
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropColumn('kanban_sprints', 'status');
    }
}
