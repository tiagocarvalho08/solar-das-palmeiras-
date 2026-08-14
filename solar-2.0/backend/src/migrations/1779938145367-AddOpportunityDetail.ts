import { MigrationInterface, QueryRunner } from "typeorm";

export class AddOpportunityDetail1779938145367 implements MigrationInterface {
    name = 'AddOpportunityDetail1779938145367'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "ai_assessment_opportunity_details" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "consolidated_opportunity_id" uuid NOT NULL, "problem_solved" text, "how_it_works" text, "core_value" text, "mvp_description" text, "solution_flow" json, "modules" json, "prerequisites" json, "risks" json, "estimate_mvp_weeks" integer NOT NULL DEFAULT '0', "estimate_total_weeks" integer NOT NULL DEFAULT '0', "required_profiles" json, "development_cost_range" json, "roi_12_months_percent" double precision NOT NULL DEFAULT '0', "payback_months" integer NOT NULL DEFAULT '0', "estimate_technical_complexity" character varying, "estimate_justification" text, "stage_gate" json, "next_steps" json, CONSTRAINT "REL_7fe6dde4973371394364a427e8" UNIQUE ("consolidated_opportunity_id"), CONSTRAINT "PK_9e046b39696152a7fe2e477e2b3" PRIMARY KEY ("id"))`);
        
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" DROP COLUMN "strategy_leadership"`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" ADD "strategy_leadership" double precision NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" DROP COLUMN "data_readiness"`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" ADD "data_readiness" double precision NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" DROP COLUMN "technology_platform"`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" ADD "technology_platform" double precision NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" DROP COLUMN "people_culture"`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" ADD "people_culture" double precision NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" DROP COLUMN "processes_operations"`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" ADD "processes_operations" double precision NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" DROP COLUMN "governance_responsible_ai"`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" ADD "governance_responsible_ai" double precision NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" DROP COLUMN "use_case_portfolio"`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" ADD "use_case_portfolio" double precision NOT NULL DEFAULT '0'`);

        await queryRunner.query(`ALTER TABLE "ai_assessment_opportunity_details" ADD CONSTRAINT "FK_7fe6dde4973371394364a427e8a" FOREIGN KEY ("consolidated_opportunity_id") REFERENCES "ai_assessment_consolidated_opportunities"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "ai_assessment_opportunity_details" DROP CONSTRAINT "FK_7fe6dde4973371394364a427e8a"`);
        
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" DROP COLUMN "use_case_portfolio"`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" ADD "use_case_portfolio" integer NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" DROP COLUMN "governance_responsible_ai"`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" ADD "governance_responsible_ai" integer NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" DROP COLUMN "processes_operations"`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" ADD "processes_operations" integer NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" DROP COLUMN "people_culture"`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" ADD "people_culture" integer NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" DROP COLUMN "technology_platform"`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" ADD "technology_platform" integer NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" DROP COLUMN "data_readiness"`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" ADD "data_readiness" integer NOT NULL DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" DROP COLUMN "strategy_leadership"`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" ADD "strategy_leadership" integer NOT NULL DEFAULT '0'`);
        
        await queryRunner.query(`DROP TABLE "ai_assessment_opportunity_details"`);
    }
}
