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

@Module({
    imports: [
        TypeOrmModule.forFeature([Campaign, CampaignGoalImport, CampaignGoal]),
        AuditModule,
        HttpModule,
    ],
    controllers: [CampaignsController],
    providers: [CampaignsService, CampaignGoalsService],
    exports: [CampaignsService, CampaignGoalsService],
})
export class CampaignsModule { }
