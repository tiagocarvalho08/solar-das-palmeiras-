import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class SyncKanbanSchema1767810200000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        // 1. Sync 'kanban_cards'
        await this.syncTable(queryRunner, 'kanban_cards', [
            { name: 'target_date', type: 'timestamp', isNullable: true },
            { name: 'status', type: 'varchar', length: '50', default: "'TODO'" },
            { name: 'points', type: 'int', default: 0 },
            { name: 'is_community', type: 'boolean', default: false },
            { name: 'completed_at', type: 'timestamp', isNullable: true },
            { name: 'type_id', type: 'uuid', isNullable: true },
            { name: 'parent_id', type: 'uuid', isNullable: true }
        ]);

        // 2. Sync 'kanban_lanes'
        await this.syncTable(queryRunner, 'kanban_lanes', [
            { name: 'is_backlog', type: 'boolean', default: false }
        ]);

        // 3. Sync 'kanban_sprints'
        await this.syncTable(queryRunner, 'kanban_sprints', [
            { name: 'goal', type: 'text', isNullable: true },
            { name: 'is_active', type: 'boolean', default: false },
            { name: 'status', type: 'varchar', length: '20', default: "'open'" }
        ]);

        // 4. Sync 'kanban_squads'
        await this.syncTable(queryRunner, 'kanban_squads', [
            { name: 'objective', type: 'text', isNullable: true }
        ]);

        // 5. Sync 'kanban_squad_members'
        await this.syncTable(queryRunner, 'kanban_squad_members', [
            { name: 'last_read_chat_at', type: 'timestamp', isNullable: true }
        ]);

        // 6. Sync 'kanban_card_comments'
        await this.syncTable(queryRunner, 'kanban_card_comments', [
            { name: 'type', type: 'enum', enum: ['PUBLIC', 'INTERNAL'], default: "'PUBLIC'" }
        ]);

        // 7. Sync 'kanban_lane_automations'
        await this.syncTable(queryRunner, 'kanban_lane_automations', [
            { name: 'is_active', type: 'boolean', default: true }
        ]);

        // 8. Sync 'kanban_squad_messages'
        await this.syncTable(queryRunner, 'kanban_squad_messages', [
            { name: 'sprint_id', type: 'uuid', isNullable: true }
        ]);
    }

    private async syncTable(queryRunner: QueryRunner, tableName: string, columns: any[]) {
        const table = await queryRunner.getTable(tableName);
        if (!table) return;

        for (const col of columns) {
            if (!table.findColumnByName(col.name)) {

                // Handle enum type specifically for postgres if needed, 
                // but TableColumn doesn't support 'enum' directly without enumName.
                // For simplicity/safety in this sync script, we treat enums as varchar with check or just text if compatible,
                // OR we strictly define them.
                // However, typeorm 'type: enum' usually creates a custom type.
                // If column is missing, creating it might require creating the ENUM type first.

                let columnObj: any = {
                    name: col.name,
                    type: col.type,
                    isNullable: col.isNullable,
                    default: col.default
                };

                if (col.length) columnObj.length = col.length;

                if (col.type === 'enum') {
                    // Start simple: try to add column. If enum type doesn't exist, it might fail.
                    // But usually, existing migrations created the enum.
                    // If we are just adding a column that uses an EXISTING enum, it's fine.
                    // If the enum itself is new, we need to create it.
                    columnObj.enum = col.enum;
                }

                await queryRunner.addColumn(tableName, new TableColumn(columnObj));
            }
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }
}
