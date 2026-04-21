import { MigrationInterface, QueryRunner } from "typeorm";

export class DumontBaseline1713123600000 implements MigrationInterface {
    name = 'DumontBaseline1713123600000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Criar tabela de workflow
        await queryRunner.query(`CREATE TABLE "dumont_workflow" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "title" character varying(255) NOT NULL, 
            "user_id" character varying(100), 
            "status" character varying(50) NOT NULL DEFAULT 'PENDING', 
            "current_step_id" uuid, 
            "context" jsonb, 
            "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), 
            "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), 
            CONSTRAINT "PK_dumont_workflow_id" PRIMARY KEY ("id")
        )`);

        // Criar tabela de steps (definições)
        await queryRunner.query(`CREATE TABLE "dumont_step" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "title" character varying(255) NOT NULL, 
            "start_message" text, 
            "end_message" text, 
            "executor_class" character varying(100) NOT NULL, 
            "predecessor_id" uuid, 
            "manual_md" text, 
            "is_generic" boolean NOT NULL DEFAULT false, 
            "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), 
            "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), 
            CONSTRAINT "PK_dumont_step_id" PRIMARY KEY ("id")
        )`);

        // FK para predecessor
        await queryRunner.query(`ALTER TABLE "dumont_step" ADD CONSTRAINT "FK_dumont_step_predecessor" FOREIGN KEY ("predecessor_id") REFERENCES "dumont_step"("id") ON DELETE SET NULL ON UPDATE NO ACTION`);

        // Criar tabela de execuções de steps
        await queryRunner.query(`CREATE TABLE "dumont_step_execution" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "workflow_id" uuid NOT NULL, 
            "step_id" uuid NOT NULL, 
            "status" character varying(50) NOT NULL DEFAULT 'PENDING', 
            "input_data" jsonb, 
            "output_data" jsonb, 
            "started_at" TIMESTAMP WITH TIME ZONE, 
            "finished_at" TIMESTAMP WITH TIME ZONE, 
            "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), 
            "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), 
            CONSTRAINT "PK_dumont_step_execution_id" PRIMARY KEY ("id")
        )`);

        // FKs para execução
        await queryRunner.query(`ALTER TABLE "dumont_step_execution" ADD CONSTRAINT "FK_dumont_step_exec_workflow" FOREIGN KEY ("workflow_id") REFERENCES "dumont_workflow"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "dumont_step_execution" ADD CONSTRAINT "FK_dumont_step_exec_step" FOREIGN KEY ("step_id") REFERENCES "dumont_step"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);

        // Criar tabela de mensagens de chat
        await queryRunner.query(`CREATE TABLE "dumont_chat_message" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "workflow_id" uuid NOT NULL, 
            "sender" character varying(50) NOT NULL, 
            "content" text NOT NULL, 
            "metadata" jsonb, 
            "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), 
            "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), 
            CONSTRAINT "PK_dumont_chat_message_id" PRIMARY KEY ("id")
        )`);

        // FK para mensagem de chat
        await queryRunner.query(`ALTER TABLE "dumont_chat_message" ADD CONSTRAINT "FK_dumont_chat_msg_workflow" FOREIGN KEY ("workflow_id") REFERENCES "dumont_workflow"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);

        // Índices para performance
        await queryRunner.query(`CREATE INDEX "IDX_dumont_workflow_status" ON "dumont_workflow" ("status")`);
        await queryRunner.query(`CREATE INDEX "IDX_dumont_workflow_user" ON "dumont_workflow" ("user_id")`);
        await queryRunner.query(`CREATE INDEX "IDX_dumont_chat_workflow" ON "dumont_chat_message" ("workflow_id")`);
        await queryRunner.query(`CREATE INDEX "IDX_dumont_step_exec_workflow" ON "dumont_step_execution" ("workflow_id")`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "dumont_chat_message"`);
        await queryRunner.query(`DROP TABLE "dumont_step_execution"`);
        await queryRunner.query(`DROP TABLE "dumont_step"`);
        await queryRunner.query(`DROP TABLE "dumont_workflow"`);
    }
}
