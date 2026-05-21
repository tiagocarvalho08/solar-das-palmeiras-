import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Lead } from './entities/lead.entity';
import { Interaction } from './entities/interaction.entity';
import { Campaign } from './entities/campaign.entity';
import { CampaignStep } from './entities/campaign-step.entity';
import { Task } from './entities/task.entity';
import { LeadProduct } from './entities/lead-product.entity';
import { LeadCampaign } from './entities/lead-campaign.entity';
import { LeadsService } from './services/leads.service';
import { SalesPilotController } from './controllers/salespilot.controller';
import { InteractionsService } from './services/interactions.service';
import { CampaignsService } from './services/campaigns.service';
import { CopilotService } from './services/copilot.service';
import { CampaignExecutionService } from './services/campaign-execution.service';
import { DatabaseRepairService } from './services/database-repair.service';
import { UsersModule } from '../users/users.module';
import { DumontModule } from '../dumont/dumont.module';
import { ConfigurationModule } from '../configuration/configuration.module';
import { SalesPilotAiService } from './services/salespilot-ai.service';

@Module({
    imports: [
        TypeOrmModule.forFeature([
            Lead, 
            Interaction, 
            Campaign, 
            CampaignStep, 
            Task, 
            LeadProduct,
            LeadCampaign
        ]),
        UsersModule,
        DumontModule,
        ConfigurationModule,
    ],
    controllers: [SalesPilotController],
    providers: [
        LeadsService,
        InteractionsService,
        CampaignsService, 
        CopilotService,
        CampaignExecutionService,
        DatabaseRepairService,
        SalesPilotAiService
    ],
    exports: [LeadsService, CampaignsService, CopilotService, CampaignExecutionService, SalesPilotAiService],
})
export class SalesPilotModule {}
