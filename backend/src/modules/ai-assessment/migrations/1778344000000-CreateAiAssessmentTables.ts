import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateAiAssessmentTables1778344000000 implements MigrationInterface {
    name = 'CreateAiAssessmentTables1778344000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "ai_assessment_participants" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "name" character varying NOT NULL, 
            "email" character varying NOT NULL, 
            "phone" character varying, 
            "department" character varying, 
            "role" character varying, 
            "tags" character varying, 
            "token" character varying, 
            CONSTRAINT "UQ_ai_assessment_token" UNIQUE ("token"), 
            CONSTRAINT "PK_ai_assessment_participants" PRIMARY KEY ("id")
        )`);

        await queryRunner.query(`CREATE TABLE "ai_assessment_messages" (
            "id" uuid NOT NULL DEFAULT uuid_generate_v4(), 
            "created_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "updated_at" TIMESTAMP NOT NULL DEFAULT now(), 
            "role" character varying NOT NULL, 
            "content" text NOT NULL, 
            "participant_id" uuid NOT NULL, 
            CONSTRAINT "PK_ai_assessment_messages" PRIMARY KEY ("id")
        )`);

        await queryRunner.query(`ALTER TABLE "ai_assessment_messages" ADD CONSTRAINT "FK_ai_assessment_messages_participant" FOREIGN KEY ("participant_id") REFERENCES "ai_assessment_participants"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "ai_assessment_messages" DROP CONSTRAINT "FK_ai_assessment_messages_participant"`);
        await queryRunner.query(`DROP TABLE "ai_assessment_messages"`);
        await queryRunner.query(`DROP TABLE "ai_assessment_participants"`);
    }
}
