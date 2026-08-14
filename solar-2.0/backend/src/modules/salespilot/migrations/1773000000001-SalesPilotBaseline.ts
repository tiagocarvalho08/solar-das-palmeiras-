import { MigrationInterface, QueryRunner } from "typeorm";

export class SalesPilotBaseline1773000000001 implements MigrationInterface {
    name = 'SalesPilotBaseline1773000000001'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Leads Table
        await queryRunner.query(`CREATE TABLE "salespilot_leads" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            "name" character varying NOT NULL,
            "company" character varying,
            "whatsapp" character varying,
            "email" character varying,
            "tags" character varying,
            "status" character varying DEFAULT 'NEW',
            "responsible_id" uuid,
            "is_ai_managed" boolean DEFAULT false,
            "observations" text,
            CONSTRAINT "PK_salespilot_leads_id" PRIMARY KEY ("id")
        )`);

        // Interactions Table (Timeline)
        await queryRunner.query(`CREATE TABLE "salespilot_interactions" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            "lead_id" uuid NOT NULL,
            "type" character varying NOT NULL,
            "content" text,
            "metadata" text,
            "ocr_text" text,
            CONSTRAINT "PK_salespilot_interactions_id" PRIMARY KEY ("id")
        )`);

        // Campaigns Table
        await queryRunner.query(`CREATE TABLE "salespilot_campaigns" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            "name" character varying NOT NULL,
            "prompt" text,
            "objective" character varying,
            "status" character varying DEFAULT 'DRAFT',
            CONSTRAINT "PK_salespilot_campaigns_id" PRIMARY KEY ("id")
        )`);

        // Campaign Steps Table
        await queryRunner.query(`CREATE TABLE "salespilot_campaign_steps" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            "campaign_id" uuid NOT NULL,
            "step_order" integer NOT NULL,
            "channel" character varying NOT NULL,
            "content_template" text,
            "wait_time" character varying,
            CONSTRAINT "PK_salespilot_campaign_steps_id" PRIMARY KEY ("id")
        )`);

        // Tasks Table (The Brain)
        await queryRunner.query(`CREATE TABLE "salespilot_tasks" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
            "created_at" TIMESTAMP NOT NULL DEFAULT now(),
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
            "lead_id" uuid NOT NULL,
            "user_id" uuid,
            "title" character varying NOT NULL,
            "description" text,
            "due_date" TIMESTAMP,
            "priority" character varying DEFAULT 'MEDIUM',
            "status" character varying DEFAULT 'PENDING',
            CONSTRAINT "PK_salespilot_tasks_id" PRIMARY KEY ("id")
        )`);

        // Foreign Keys
        await queryRunner.query(`ALTER TABLE "salespilot_leads" ADD CONSTRAINT "FK_salespilot_leads_responsible" FOREIGN KEY ("responsible_id") REFERENCES "users_users"("id") ON DELETE SET NULL`);
        await queryRunner.query(`ALTER TABLE "salespilot_interactions" ADD CONSTRAINT "FK_salespilot_interactions_lead" FOREIGN KEY ("lead_id") REFERENCES "salespilot_leads"("id") ON DELETE CASCADE`);
        await queryRunner.query(`ALTER TABLE "salespilot_campaign_steps" ADD CONSTRAINT "FK_salespilot_campaign_steps_campaign" FOREIGN KEY ("campaign_id") REFERENCES "salespilot_campaigns"("id") ON DELETE CASCADE`);
        await queryRunner.query(`ALTER TABLE "salespilot_tasks" ADD CONSTRAINT "FK_salespilot_tasks_lead" FOREIGN KEY ("lead_id") REFERENCES "salespilot_leads"("id") ON DELETE CASCADE`);
        await queryRunner.query(`ALTER TABLE "salespilot_tasks" ADD CONSTRAINT "FK_salespilot_tasks_user" FOREIGN KEY ("user_id") REFERENCES "users_users"("id") ON DELETE SET NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "salespilot_tasks" DROP CONSTRAINT "FK_salespilot_tasks_user"`);
        await queryRunner.query(`ALTER TABLE "salespilot_tasks" DROP CONSTRAINT "FK_salespilot_tasks_lead"`);
        await queryRunner.query(`ALTER TABLE "salespilot_campaign_steps" DROP CONSTRAINT "FK_salespilot_campaign_steps_campaign"`);
        await queryRunner.query(`ALTER TABLE "salespilot_interactions" DROP CONSTRAINT "FK_salespilot_interactions_lead"`);
        await queryRunner.query(`ALTER TABLE "salespilot_leads" DROP CONSTRAINT "FK_salespilot_leads_responsible"`);

        await queryRunner.query(`DROP TABLE "salespilot_tasks"`);
        await queryRunner.query(`DROP TABLE "salespilot_campaign_steps"`);
        await queryRunner.query(`DROP TABLE "salespilot_campaigns"`);
        await queryRunner.query(`DROP TABLE "salespilot_interactions"`);
        await queryRunner.query(`DROP TABLE "salespilot_leads"`);
    }
}
