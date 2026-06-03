import { MigrationInterface, QueryRunner } from "typeorm";

export class AddAiAssessmentStrategicFields1780508349559 implements MigrationInterface {
    name = 'AddAiAssessmentStrategicFields1780508349559'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "ai_assessment_pains" ADD "canonical_pain_id" character varying`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_pains" ADD "evidence_quote" text`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_consolidated_pains" ADD "canonical_pain_id" character varying`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_opportunity_details" ADD "annual_financial_gain_brl_note" text`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "ai_assessment_opportunity_details" DROP COLUMN "annual_financial_gain_brl_note"`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_consolidated_pains" DROP COLUMN "canonical_pain_id"`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_pains" DROP COLUMN "evidence_quote"`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_pains" DROP COLUMN "canonical_pain_id"`);
    }
}
