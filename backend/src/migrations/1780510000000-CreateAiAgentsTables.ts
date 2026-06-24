import { MigrationInterface, QueryRunner, Table, TableForeignKey } from "typeorm";

export class CreateAiAgentsTables1780510000000 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        // 1. ai_agents_processes
        await queryRunner.createTable(new Table({
            name: "ai_agents_processes",
            columns: [
                { name: "id", type: "uuid", isPrimary: true, isGenerated: true, generationStrategy: "uuid" },
                { name: "name", type: "varchar", length: "255", isNullable: false },
                { name: "description", type: "text", isNullable: true },
                { name: "start_date", type: "timestamp", isNullable: false },
                { name: "end_date", type: "timestamp", isNullable: true },
                { name: "status", type: "varchar", length: "50", default: "'Ativo'", isNullable: false },
                { name: "created_at", type: "timestamp", default: "now()", isNullable: false },
                { name: "updated_at", type: "timestamp", default: "now()", isNullable: false }
            ]
        }), true);

        // 2. ai_agents_steps
        await queryRunner.createTable(new Table({
            name: "ai_agents_steps",
            columns: [
                { name: "id", type: "uuid", isPrimary: true, isGenerated: true, generationStrategy: "uuid" },
                { name: "process_id", type: "uuid", isNullable: false },
                { name: "name", type: "varchar", length: "255", isNullable: false },
                { name: "description", type: "text", isNullable: true },
                { name: "prompt", type: "text", isNullable: false },
                { name: "order", type: "integer", default: 0, isNullable: false },
                { name: "created_at", type: "timestamp", default: "now()", isNullable: false },
                { name: "updated_at", type: "timestamp", default: "now()", isNullable: false }
            ]
        }), true);

        await queryRunner.createForeignKey("ai_agents_steps", new TableForeignKey({
            columnNames: ["process_id"],
            referencedColumnNames: ["id"],
            referencedTableName: "ai_agents_processes",
            onDelete: "CASCADE"
        }));

        // 3. ai_agents_process_executions
        await queryRunner.createTable(new Table({
            name: "ai_agents_process_executions",
            columns: [
                { name: "id", type: "uuid", isPrimary: true, isGenerated: true, generationStrategy: "uuid" },
                { name: "process_id", type: "uuid", isNullable: false },
                { name: "current_step_id", type: "uuid", isNullable: true },
                { name: "status", type: "varchar", length: "50", default: "'running'", isNullable: false },
                { name: "created_at", type: "timestamp", default: "now()", isNullable: false },
                { name: "updated_at", type: "timestamp", default: "now()", isNullable: false }
            ]
        }), true);

        await queryRunner.createForeignKey("ai_agents_process_executions", new TableForeignKey({
            columnNames: ["process_id"],
            referencedColumnNames: ["id"],
            referencedTableName: "ai_agents_processes",
            onDelete: "CASCADE"
        }));

        await queryRunner.createForeignKey("ai_agents_process_executions", new TableForeignKey({
            columnNames: ["current_step_id"],
            referencedColumnNames: ["id"],
            referencedTableName: "ai_agents_steps",
            onDelete: "SET NULL"
        }));

        // 4. ai_agents_step_executions
        await queryRunner.createTable(new Table({
            name: "ai_agents_step_executions",
            columns: [
                { name: "id", type: "uuid", isPrimary: true, isGenerated: true, generationStrategy: "uuid" },
                { name: "process_execution_id", type: "uuid", isNullable: false },
                { name: "step_id", type: "uuid", isNullable: false },
                { name: "status", type: "varchar", length: "50", default: "'running'", isNullable: false },
                { name: "prompt_input", type: "text", isNullable: false },
                { name: "response_output", type: "text", isNullable: true },
                { name: "created_at", type: "timestamp", default: "now()", isNullable: false },
                { name: "updated_at", type: "timestamp", default: "now()", isNullable: false }
            ]
        }), true);

        await queryRunner.createForeignKey("ai_agents_step_executions", new TableForeignKey({
            columnNames: ["process_execution_id"],
            referencedColumnNames: ["id"],
            referencedTableName: "ai_agents_process_executions",
            onDelete: "CASCADE"
        }));

        await queryRunner.createForeignKey("ai_agents_step_executions", new TableForeignKey({
            columnNames: ["step_id"],
            referencedColumnNames: ["id"],
            referencedTableName: "ai_agents_steps",
            onDelete: "CASCADE"
        }));

        // 5. ai_agents_event_logs
        await queryRunner.createTable(new Table({
            name: "ai_agents_event_logs",
            columns: [
                { name: "id", type: "uuid", isPrimary: true, isGenerated: true, generationStrategy: "uuid" },
                { name: "event_id", type: "varchar", length: "50", isNullable: false },
                { name: "agent", type: "varchar", length: "100", isNullable: false },
                { name: "event_description", type: "text", isNullable: false },
                { name: "client", type: "varchar", length: "255", isNullable: true },
                { name: "origin", type: "varchar", length: "255", isNullable: true },
                { name: "status", type: "varchar", length: "50", isNullable: false },
                { name: "human_action", type: "varchar", length: "100", isNullable: true },
                { name: "process_execution_id", type: "uuid", isNullable: true },
                { name: "step_execution_id", type: "uuid", isNullable: true },
                { name: "created_at", type: "timestamp", default: "now()", isNullable: false },
                { name: "updated_at", type: "timestamp", default: "now()", isNullable: false }
            ]
        }), true);

        await queryRunner.createForeignKey("ai_agents_event_logs", new TableForeignKey({
            columnNames: ["process_execution_id"],
            referencedColumnNames: ["id"],
            referencedTableName: "ai_agents_process_executions",
            onDelete: "SET NULL"
        }));

        await queryRunner.createForeignKey("ai_agents_event_logs", new TableForeignKey({
            columnNames: ["step_execution_id"],
            referencedColumnNames: ["id"],
            referencedTableName: "ai_agents_step_executions",
            onDelete: "SET NULL"
        }));

        // 6. ai_agents_approval_queue
        await queryRunner.createTable(new Table({
            name: "ai_agents_approval_queue",
            columns: [
                { name: "id", type: "uuid", isPrimary: true, isGenerated: true, generationStrategy: "uuid" },
                { name: "event_id", type: "varchar", length: "50", isNullable: false },
                { name: "process_execution_id", type: "uuid", isNullable: true },
                { name: "step_execution_id", type: "uuid", isNullable: true },
                { name: "proposed_action", type: "text", isNullable: false },
                { name: "confidence", type: "integer", default: 0, isNullable: false },
                { name: "agent_name", type: "varchar", length: "100", isNullable: false },
                { name: "status", type: "varchar", length: "50", default: "'pending'", isNullable: false },
                { name: "action_type", type: "varchar", length: "50", default: "'conversar'", isNullable: false },
                { name: "suggested_payload", type: "text", isNullable: true },
                { name: "created_at", type: "timestamp", default: "now()", isNullable: false },
                { name: "updated_at", type: "timestamp", default: "now()", isNullable: false }
            ]
        }), true);

        await queryRunner.createForeignKey("ai_agents_approval_queue", new TableForeignKey({
            columnNames: ["process_execution_id"],
            referencedColumnNames: ["id"],
            referencedTableName: "ai_agents_process_executions",
            onDelete: "SET NULL"
        }));

        await queryRunner.createForeignKey("ai_agents_approval_queue", new TableForeignKey({
            columnNames: ["step_execution_id"],
            referencedColumnNames: ["id"],
            referencedTableName: "ai_agents_step_executions",
            onDelete: "SET NULL"
        }));

        // 7. ai_agents_queue_chats
        await queryRunner.createTable(new Table({
            name: "ai_agents_queue_chats",
            columns: [
                { name: "id", type: "uuid", isPrimary: true, isGenerated: true, generationStrategy: "uuid" },
                { name: "approval_queue_id", type: "uuid", isNullable: false },
                { name: "sender", type: "varchar", length: "50", isNullable: false },
                { name: "message", type: "text", isNullable: false },
                { name: "created_at", type: "timestamp", default: "now()", isNullable: false },
                { name: "updated_at", type: "timestamp", default: "now()", isNullable: false }
            ]
        }), true);

        await queryRunner.createForeignKey("ai_agents_queue_chats", new TableForeignKey({
            columnNames: ["approval_queue_id"],
            referencedColumnNames: ["id"],
            referencedTableName: "ai_agents_approval_queue",
            onDelete: "CASCADE"
        }));
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop de tabelas em ordem reversa
        await queryRunner.dropTable("ai_agents_queue_chats");
        await queryRunner.dropTable("ai_agents_approval_queue");
        await queryRunner.dropTable("ai_agents_event_logs");
        await queryRunner.dropTable("ai_agents_step_executions");
        await queryRunner.dropTable("ai_agents_process_executions");
        await queryRunner.dropTable("ai_agents_steps");
        await queryRunner.dropTable("ai_agents_processes");
    }

}
