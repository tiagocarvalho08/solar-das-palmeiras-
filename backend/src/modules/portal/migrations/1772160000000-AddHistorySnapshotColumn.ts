import { MigrationInterface, QueryRunner, TableColumn } from "typeorm";

export class AddHistorySnapshotColumn1772160000000 implements MigrationInterface {
    name = 'AddHistorySnapshotColumn1772160000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // history_portal_
        const hasHistoryTable = await queryRunner.hasTable("history_portal_");
        if (hasHistoryTable) {
            const hasSnapshot = await queryRunner.hasColumn("history_portal_", "snapshot");
            if (!hasSnapshot) {
                await queryRunner.addColumn("history_portal_", new TableColumn({
                    name: "snapshot",
                    type: "text",
                    isNullable: true,
                }));
            }
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        const hasHistoryTable = await queryRunner.hasTable("history_portal_");
        if (hasHistoryTable) {
            const hasSnapshot = await queryRunner.hasColumn("history_portal_", "snapshot");
            if (hasSnapshot) {
                await queryRunner.dropColumn("history_portal_", "snapshot");
            }
        }
    }
}
