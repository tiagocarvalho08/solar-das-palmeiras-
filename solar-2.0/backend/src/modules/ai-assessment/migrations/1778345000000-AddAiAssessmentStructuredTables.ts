import { MigrationInterface, QueryRunner } from "typeorm";

export class AddAiAssessmentStructuredTables1778345000000 implements MigrationInterface {
    name = 'AddAiAssessmentStructuredTables1778345000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "ai_assessment_interviews" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "participant_id" uuid NOT NULL,
            "company_id" character varying,
            "interviewee_name" character varying,
            "role" character varying,
            "department" character varying,
            "interview_duration_min" integer DEFAULT 0,
            "started_at" TIMESTAMP,
            "finished_at" TIMESTAMP,
            "status" character varying DEFAULT 'in_progress',
            "executive_summary" text,
            "general_sentiment" character varying,
            "overload_index" float DEFAULT 0,
            "rework_index" float DEFAULT 0,
            "dependency_index" float DEFAULT 0,
            "ai_maturity_index" float DEFAULT 0,
            CONSTRAINT "PK_ai_assessment_interviews" PRIMARY KEY ("id")
        )`);

        await queryRunner.query(`CREATE TABLE "ai_assessment_processes" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "interview_id" uuid NOT NULL,
            "process_name" character varying NOT NULL,
            "description" text,
            "frequency" character varying DEFAULT 'daily',
            "estimated_time_min" integer DEFAULT 0,
            "criticality" integer DEFAULT 0,
            "is_manual" boolean DEFAULT true,
            "depends_on_other_system" boolean DEFAULT false,
            "systems_count" integer DEFAULT 0,
            CONSTRAINT "PK_ai_assessment_processes" PRIMARY KEY ("id")
        )`);

        await queryRunner.query(`CREATE TABLE "ai_assessment_pains" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "interview_id" uuid NOT NULL,
            "process_id" uuid,
            "category" character varying NOT NULL,
            "description" text NOT NULL,
            "impact" integer DEFAULT 0,
            "frequency" integer DEFAULT 0,
            "lost_time_hours_month" float DEFAULT 0,
            "detected_emotion" character varying,
            "suspected_root_cause" text,
            "involves_other_areas" boolean DEFAULT false,
            CONSTRAINT "PK_ai_assessment_pains" PRIMARY KEY ("id")
        )`);

        await queryRunner.query(`CREATE TABLE "ai_assessment_frictions" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "interview_id" uuid NOT NULL,
            "origin_area" character varying NOT NULL,
            "dependent_area" character varying NOT NULL,
            "dependency_reason" text NOT NULL,
            "frequency" character varying,
            "operational_impact" integer DEFAULT 0,
            "generates_queue" boolean DEFAULT false,
            "generates_rework" boolean DEFAULT false,
            CONSTRAINT "PK_ai_assessment_frictions" PRIMARY KEY ("id")
        )`);

        await queryRunner.query(`CREATE TABLE "ai_assessment_systems" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "interview_id" uuid NOT NULL,
            "system_name" character varying NOT NULL,
            "system_type" character varying DEFAULT 'erp',
            "reported_problem" text,
            "needs_data_copy" boolean DEFAULT false,
            "perceived_quality" integer DEFAULT 0,
            CONSTRAINT "PK_ai_assessment_systems" PRIMARY KEY ("id")
        )`);

        await queryRunner.query(`CREATE TABLE "ai_assessment_activities" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "interview_id" uuid NOT NULL,
            "description" text NOT NULL,
            "frequency_per_day" float DEFAULT 0,
            "average_time_min" integer DEFAULT 0,
            "involves_typing" boolean DEFAULT false,
            "involves_copy_paste" boolean DEFAULT false,
            "involves_manual_reading" boolean DEFAULT false,
            CONSTRAINT "PK_ai_assessment_activities" PRIMARY KEY ("id")
        )`);

        await queryRunner.query(`CREATE TABLE "ai_assessment_opportunities" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "interview_id" uuid NOT NULL,
            "title" character varying NOT NULL,
            "description" text NOT NULL,
            "ai_type" character varying DEFAULT 'assistente_operacional',
            "related_pain_id" uuid,
            "estimated_impact" integer DEFAULT 0,
            "execution_complexity" integer DEFAULT 0,
            "viability" integer DEFAULT 0,
            "monthly_hours_saving" float DEFAULT 0,
            "estimated_financial_gain" float DEFAULT 0,
            "priority" character varying DEFAULT 'media',
            "ai_confidence" float DEFAULT 0,
            "implementation_recommendation" text,
            CONSTRAINT "PK_ai_assessment_opportunities" PRIMARY KEY ("id")
        )`);

        await queryRunner.query(`CREATE TABLE "ai_assessment_maturity" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "interview_id" uuid NOT NULL,
            "current_ai_usage" integer DEFAULT 0,
            "structured_data" integer DEFAULT 0,
            "systems_integration" integer DEFAULT 0,
            "process_standardization" integer DEFAULT 0,
            "cultural_openness" integer DEFAULT 0,
            "governance" integer DEFAULT 0,
            "existing_automation" integer DEFAULT 0,
            CONSTRAINT "PK_ai_assessment_maturity" PRIMARY KEY ("id")
        )`);

        await queryRunner.query(`CREATE TABLE "ai_assessment_insights" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "interview_id" uuid NOT NULL,
            "insight_type" character varying NOT NULL,
            "description" text NOT NULL,
            "criticality" integer DEFAULT 0,
            CONSTRAINT "PK_ai_assessment_insights" PRIMARY KEY ("id")
        )`);

        // Foreign Keys
        await queryRunner.query(`ALTER TABLE "ai_assessment_interviews" ADD CONSTRAINT "FK_ai_assessment_interviews_participant" FOREIGN KEY ("participant_id") REFERENCES "ai_assessment_participants"("id") ON DELETE CASCADE`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_processes" ADD CONSTRAINT "FK_ai_assessment_processes_interview" FOREIGN KEY ("interview_id") REFERENCES "ai_assessment_interviews"("id") ON DELETE CASCADE`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_pains" ADD CONSTRAINT "FK_ai_assessment_pains_interview" FOREIGN KEY ("interview_id") REFERENCES "ai_assessment_interviews"("id") ON DELETE CASCADE`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_frictions" ADD CONSTRAINT "FK_ai_assessment_frictions_interview" FOREIGN KEY ("interview_id") REFERENCES "ai_assessment_interviews"("id") ON DELETE CASCADE`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_systems" ADD CONSTRAINT "FK_ai_assessment_systems_interview" FOREIGN KEY ("interview_id") REFERENCES "ai_assessment_interviews"("id") ON DELETE CASCADE`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_activities" ADD CONSTRAINT "FK_ai_assessment_activities_interview" FOREIGN KEY ("interview_id") REFERENCES "ai_assessment_interviews"("id") ON DELETE CASCADE`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_opportunities" ADD CONSTRAINT "FK_ai_assessment_opportunities_interview" FOREIGN KEY ("interview_id") REFERENCES "ai_assessment_interviews"("id") ON DELETE CASCADE`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" ADD CONSTRAINT "FK_ai_assessment_maturity_interview" FOREIGN KEY ("interview_id") REFERENCES "ai_assessment_interviews"("id") ON DELETE CASCADE`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_insights" ADD CONSTRAINT "FK_ai_assessment_insights_interview" FOREIGN KEY ("interview_id") REFERENCES "ai_assessment_interviews"("id") ON DELETE CASCADE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "ai_assessment_insights"`);
        await queryRunner.query(`DROP TABLE "ai_assessment_maturity"`);
        await queryRunner.query(`DROP TABLE "ai_assessment_opportunities"`);
        await queryRunner.query(`DROP TABLE "ai_assessment_activities"`);
        await queryRunner.query(`DROP TABLE "ai_assessment_systems"`);
        await queryRunner.query(`DROP TABLE "ai_assessment_frictions"`);
        await queryRunner.query(`DROP TABLE "ai_assessment_pains"`);
        await queryRunner.query(`DROP TABLE "ai_assessment_processes"`);
        await queryRunner.query(`DROP TABLE "ai_assessment_interviews"`);
    }
}
