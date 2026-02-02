import { MigrationInterface, QueryRunner, Table, TableForeignKey, TableUnique } from 'typeorm';

export class CreateKanbanSquadsTables1706644000000 implements MigrationInterface {
    name = 'CreateKanbanSquadsTables1706644000000';

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Criar tabela kanban_squads
        await queryRunner.createTable(
            new Table({
                name: 'kanban_squads',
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
                        length: '100',
                        isNullable: false,
                    },
                    {
                        name: 'objective',
                        type: 'text',
                        isNullable: true,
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
                ],
            }),
            true,
        );

        // Criar tabela kanban_squad_members
        await queryRunner.createTable(
            new Table({
                name: 'kanban_squad_members',
                columns: [
                    {
                        name: 'id',
                        type: 'uuid',
                        isPrimary: true,
                        generationStrategy: 'uuid',
                        default: 'uuid_generate_v4()',
                    },
                    {
                        name: 'squad_id',
                        type: 'uuid',
                        isNullable: false,
                    },
                    {
                        name: 'user_id',
                        type: 'uuid',
                        isNullable: false,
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
                ],
            }),
            true,
        );

        // Adicionar constraint unique para squad_id + user_id
        await queryRunner.createUniqueConstraint(
            'kanban_squad_members',
            new TableUnique({
                name: 'UQ_kanban_squad_members_squad_user',
                columnNames: ['squad_id', 'user_id'],
            }),
        );

        // Adicionar FK para kanban_squads
        await queryRunner.createForeignKey(
            'kanban_squad_members',
            new TableForeignKey({
                name: 'FK_kanban_squad_members_squad',
                columnNames: ['squad_id'],
                referencedTableName: 'kanban_squads',
                referencedColumnNames: ['id'],
                onDelete: 'CASCADE',
            }),
        );

        // Adicionar FK para users
        await queryRunner.createForeignKey(
            'kanban_squad_members',
            new TableForeignKey({
                name: 'FK_kanban_squad_members_user',
                columnNames: ['user_id'],
                referencedTableName: 'users',
                referencedColumnNames: ['id'],
                onDelete: 'CASCADE',
            }),
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Remover FKs
        await queryRunner.dropForeignKey('kanban_squad_members', 'FK_kanban_squad_members_user');
        await queryRunner.dropForeignKey('kanban_squad_members', 'FK_kanban_squad_members_squad');

        // Remover constraint unique
        await queryRunner.dropUniqueConstraint('kanban_squad_members', 'UQ_kanban_squad_members_squad_user');

        // Remover tabelas
        await queryRunner.dropTable('kanban_squad_members');
        await queryRunner.dropTable('kanban_squads');
    }
}
