import { MigrationInterface, QueryRunner } from "typeorm";

export class RenameAiAssessmentMaturityColumns1778346000000 implements MigrationInterface {
    name = 'RenameAiAssessmentMaturityColumns1778346000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Renomear colunas para alinhar com modelo integrado de 7 dimensões (McKinsey/Gartner/Deloitte)
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" RENAME COLUMN "current_ai_usage" TO "strategy_leadership"`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" RENAME COLUMN "structured_data" TO "data_readiness"`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" RENAME COLUMN "systems_integration" TO "technology_platform"`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" RENAME COLUMN "process_standardization" TO "processes_operations"`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" RENAME COLUMN "cultural_openness" TO "people_culture"`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" RENAME COLUMN "governance" TO "governance_responsible_ai"`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" RENAME COLUMN "existing_automation" TO "use_case_portfolio"`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" RENAME COLUMN "strategy_leadership" TO "current_ai_usage"`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" RENAME COLUMN "data_readiness" TO "structured_data"`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" RENAME COLUMN "technology_platform" TO "systems_integration"`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" RENAME COLUMN "processes_operations" TO "process_standardization"`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" RENAME COLUMN "people_culture" TO "cultural_openness"`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" RENAME COLUMN "governance_responsible_ai" TO "governance"`);
        await queryRunner.query(`ALTER TABLE "ai_assessment_maturity" RENAME COLUMN "use_case_portfolio" TO "existing_automation"`);
    }
}
