import { MigrationInterface, QueryRunner, Table } from "typeorm";

export class CreateMcpCapabilitiesTable1780511000000 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.createTable(new Table({
            name: "ai_agents_mcp_capabilities",
            columns: [
                { name: "id", type: "uuid", isPrimary: true, isGenerated: true, generationStrategy: "uuid" },
                { name: "name", type: "varchar", length: "100", isUnique: true, isNullable: false },
                { name: "description", type: "text", isNullable: false },
                { name: "active", type: "boolean", default: true, isNullable: false },
                { name: "created_at", type: "timestamp", default: "now()", isNullable: false },
                { name: "updated_at", type: "timestamp", default: "now()", isNullable: false }
            ]
        }), true);

        // Inserir capacidades padrão (seed inicial na migration)
        const defaultCapabilities = [
            { name: 'drive_list_files', description: 'Listar arquivos de texto e documentos disponíveis em uma pasta do Google Drive.' },
            { name: 'drive_read_file', description: 'Lê o conteúdo em texto plano de um arquivo do Google Drive a partir de seu ID exclusivo.' },
            { name: 'drive_read_pdf', description: 'Baixa um arquivo PDF do Google Drive e extrai todo o seu conteúdo em texto plano.' },
            { name: 'drive_write_file', description: 'Cria e escreve conteúdo textual em um novo arquivo dentro de uma pasta do Google Drive (Requer aprovação).' },
            { name: 'drive_move_file', description: 'Move um arquivo do Google Drive para outra pasta de destino dentro do diretório compartilhado (Requer aprovação).' },
            { name: 'system_send_email', description: 'Envia um e-mail de notificação para um destinatário específico (Requer aprovação).' }
        ];

        for (const cap of defaultCapabilities) {
            await queryRunner.query(
                `INSERT INTO ai_agents_mcp_capabilities (name, description, active) VALUES ('${cap.name}', '${cap.description}', true)`
            );
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.dropTable("ai_agents_mcp_capabilities");
    }

}
