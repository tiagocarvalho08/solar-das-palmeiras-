import { AiAssessmentModule } from './ai-assessment/ai-assessment.module';
import { AiAssessmentParticipant } from './ai-assessment/entities/ai-assessment-participant.entity';
import { AiAssessmentMessage } from './ai-assessment/entities/ai-assessment-message.entity';

export const CLIENT_MODULES = [
    AiAssessmentModule,
];

export const CLIENT_ENTITIES = [
    AiAssessmentParticipant,
    AiAssessmentMessage,
];
