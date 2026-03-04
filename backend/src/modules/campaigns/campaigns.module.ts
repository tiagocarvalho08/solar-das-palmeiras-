import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HttpModule } from '@nestjs/axios';
import { CampaignsService } from './campaigns.service';
import { CampaignGoalsService } from './campaign-goals.service';
import { CampaignsController } from './campaigns.controller';
import { Campaign } from './campaign.entity';
import { CampaignGoalImport } from './entities/campaign-goal-import.entity';
import { CampaignGoal } from './entities/campaign-goal.entity';
import { AuditModule } from '../audit/audit.module';
import { CampaignParticipantImportService } from './campaign-participant-import.service';
import { CampaignParticipantImportController } from './campaign-participant-import.controller';
import { CampaignConfirmationController } from './campaign-confirmation.controller';

@Module({
    imports: [
        TypeOrmModule.forFeature([Campaign, CampaignGoalImport, CampaignGoal]),
        AuditModule,
        HttpModule,
    ],
    controllers: [
        CampaignsController,
        CampaignParticipantImportController,
        CampaignConfirmationController
    ],
    providers: [CampaignsService, CampaignGoalsService, CampaignParticipantImportService],
    exports: [CampaignsService, CampaignGoalsService, CampaignParticipantImportService],
})
export class CampaignsModule { }
