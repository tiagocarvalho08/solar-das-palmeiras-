import { MigrationInterface, QueryRunner } from "typeorm";

export class AiAssessmentConsolidations1779935903870 implements MigrationInterface {
    name = 'AiAssessmentConsolidations1779935903870'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "ai_assessment_consolidated_pains" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "report_id" uuid NOT NULL, "title" character varying NOT NULL, "description" text NOT NULL, "category" character varying, "severity" character varying, "operational_frequency" character varying, "consolidated_lost_hours_month" double precision NOT NULL DEFAULT '0', "estimated_monthly_cost_brl" double precision NOT NULL DEFAULT '0', "predominant_emotion" character varying, "consolidated_root_cause" text, CONSTRAINT "PK_54ef7a9389ab637a1626fce4dc1" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "ai_assessment_consolidated_opportunities" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "report_id" uuid NOT NULL, "title" character varying NOT NULL, "short_description" text NOT NULL, "ai_type" character varying, "impact_level" character varying, "impact_score" double precision NOT NULL DEFAULT '0', "complexity_score" double precision NOT NULL DEFAULT '0', "viability_score" double precision NOT NULL DEFAULT '0', "matrix_quadrant" character varying, "priority_order" integer NOT NULL DEFAULT '0', "monthly_hours_saving" double precision NOT NULL DEFAULT '0', "annual_financial_gain_brl" double precision NOT NULL DEFAULT '0', "avg_ai_confidence" double precision NOT NULL DEFAULT '0', CONSTRAINT "PK_67b07ad8cf92d6322a1dc60bd6b" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE TABLE "ai_assessment_consolidated_reports" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "company_id" character varying NOT NULL, "assessment_date" TIMESTAMP NOT NULL, "overall_level" character varying, "overall_score" double precision NOT NULL DEFAULT '0', "avg_overload" double precision NOT NULL DEFAULT '0', "avg_rework" double precision NOT NULL DEFAULT '0', "avg_dependency" double precision NOT NULL DEFAULT '0', "total_lost_hours_month" double precision NOT NULL DEFAULT '0', "monthly_inefficiency_cost_brl" double precision NOT NULL DEFAULT '0', "executive_summary_central_problem" text, "value_at_risk_inaction_year_brl" double precision NOT NULL DEFAULT '0', "biggest_risk_of_inaction" text, CONSTRAINT "PK_88e3a8a3183f47d3e29cba4c5d9" PRIMARY KEY ("id"))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "ai_assessment_consolidated_reports"`);
        await queryRunner.query(`DROP TABLE "ai_assessment_consolidated_opportunities"`);
        await queryRunner.query(`DROP TABLE "ai_assessment_consolidated_pains"`);
    }
}
