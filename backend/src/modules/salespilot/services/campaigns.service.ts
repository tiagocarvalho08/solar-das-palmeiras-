import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Campaign } from '../entities/campaign.entity';
import { CampaignStep, CampaignChannel } from '../entities/campaign-step.entity';

@Injectable()
export class CampaignsService {
    constructor(
        @InjectRepository(Campaign)
        private readonly campaignRepo: Repository<Campaign>,
        @InjectRepository(CampaignStep)
        private readonly stepRepo: Repository<CampaignStep>,
    ) {}

    async findAll(): Promise<Campaign[]> {
        return this.campaignRepo.find({ relations: ['steps'], order: { createdAt: 'DESC' } });
    }

    async createWithSteps(data: { name: string, briefing?: string, targetTags?: string, steps: any[] }): Promise<Campaign> {
        const campaign = this.campaignRepo.create({
            name: data.name,
            briefing: data.briefing,
            targetTags: data.targetTags,
            isActive: true
        });

        const savedCampaign = await this.campaignRepo.save(campaign);

        if (data.steps && data.steps.length > 0) {
            const steps = data.steps.map((s, idx) => this.stepRepo.create({
                campaignId: savedCampaign.id,
                channel: s.type || CampaignChannel.WHATSAPP,
                contentTemplate: s.content,
                waitTime: s.delay || 'Imediato',
                order: idx + 1
            }));
            await this.stepRepo.save(steps);
        }

        const finalCampaign = await this.campaignRepo.findOne({ 
            where: { id: savedCampaign.id }, 
            relations: ['steps'] 
        });
        
        return finalCampaign!;
    }

    async findOne(id: string): Promise<Campaign | null> {
        return this.campaignRepo.findOne({ where: { id }, relations: ['steps'] });
    }
}
