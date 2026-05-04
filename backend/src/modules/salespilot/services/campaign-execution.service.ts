import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThanOrEqual } from 'typeorm';
import { LeadCampaign, LeadCampaignStatus } from '../entities/lead-campaign.entity';
import { Campaign } from '../entities/campaign.entity';
import { CampaignStep } from '../entities/campaign-step.entity';
import { Lead } from '../entities/lead.entity';
import { CopilotService } from './copilot.service';
import * as fs from 'fs';
import * as path from 'path';
import { Interaction, InteractionType } from '../entities/interaction.entity';

@Injectable()
export class CampaignExecutionService {
    private readonly logger = new Logger(CampaignExecutionService.name);

    constructor(
        @InjectRepository(LeadCampaign)
        private leadCampaignRepo: Repository<LeadCampaign>,
        @InjectRepository(Campaign)
        private campaignRepo: Repository<Campaign>,
        @InjectRepository(CampaignStep)
        private stepRepo: Repository<CampaignStep>,
        @InjectRepository(Lead)
        private leadRepo: Repository<Lead>,
        @InjectRepository(Interaction)
        private interactionRepo: Repository<Interaction>,
        private copilotService: CopilotService,
    ) {}

    /**
     * Inscreve um lead em uma campanha
     */
    async enrollLead(leadId: string, campaignId: string): Promise<void> {
        const existing = await this.leadCampaignRepo.findOne({ where: { leadId, campaignId } });
        if (existing) return;

        const campaign = await this.campaignRepo.findOne({ where: { id: campaignId }, relations: ['steps'] });
        if (!campaign || !campaign.steps.length) return;

        const firstStep = campaign.steps.find(s => s.order === 1);
        
        const leadCampaign = this.leadCampaignRepo.create({
            leadId,
            campaignId,
            currentStepOrder: 1,
            targetDate: this.calculateTargetDate(new Date(), firstStep?.waitTime || 'Imediato'),
            status: LeadCampaignStatus.ACTIVE
        });

        await this.leadCampaignRepo.save(leadCampaign);
        this.logger.log(`Lead ${leadId} inscrito na campanha ${campaign.name}`);
    }

    /**
     * Busca todas as sugestões de próximas ações para um lead (incluindo as vencidas)
     */
    async getSuggestedActions(leadId: string): Promise<any[]> {
        const activeCampaigns = await this.leadCampaignRepo.find({
            where: { leadId, status: LeadCampaignStatus.ACTIVE },
            relations: ['campaign']
        });

        const suggestions: any[] = [];

        for (const lc of activeCampaigns) {
            const step = await this.stepRepo.findOne({
                where: { campaignId: lc.campaignId, order: lc.currentStepOrder }
            });

            if (step) {
                const isOverdue = lc.targetDate && new Date() > lc.targetDate;
                suggestions.push({
                    campaignId: lc.campaignId,
                    campaignTitle: lc.campaign.name,
                    stepId: step.id,
                    type: step.channel,
                    content: step.contentTemplate,
                    targetDate: lc.targetDate,
                    isOverdue
                });
            }
        }

        return suggestions;
    }

    /**
     * Utilitário para calcular a data alvo baseado no delay (ex: "2 days", "1 hour")
     */
    private calculateTargetDate(baseDate: Date, delay: string): Date {
        const target = new Date(baseDate);
        
        if (delay.toLowerCase().includes('imediato')) return target;

        const match = delay.match(/(\d+)\s*(hour|day|week|minute)s?/i);
        if (!match) return target;

        const value = parseInt(match[1]);
        const unit = match[2].toLowerCase();

        switch (unit) {
            case 'minute': target.setMinutes(target.getMinutes() + value); break;
            case 'hour': target.setHours(target.getHours() + value); break;
            case 'day': target.setDate(target.getDate() + value); break;
            case 'week': target.setDate(target.getDate() + value * 7); break;
        }

        return target;
    }

    /**
     * Sugere leads para uma campanha baseada no match de IA
     */
    async suggestLeadsForCampaign(campaignId: string): Promise<any[]> {
        const campaign = await this.campaignRepo.findOne({ where: { id: campaignId } });
        if (!campaign) return [];

        // Filtragem por Tags
        let leads: Lead[] = [];
        if (campaign.targetTags && campaign.targetTags !== 'todos') {
            const tags = campaign.targetTags.split(',').map(t => t.trim());
            const query = this.leadRepo.createQueryBuilder('lead');
            tags.forEach((tag, idx) => {
                if (idx === 0) query.where('lead.tags LIKE :tag', { tag: `%${tag}%` });
                else query.orWhere('lead.tags LIKE :tag', { tag: `%${tag}%` });
            });
            leads = await query.take(100).getMany();
        } else {
            leads = await this.leadRepo.find({ take: 100 });
        }
        
        if (!leads.length) return [];

        const promptPath = path.join(__dirname, '..', 'prompts', 'lead-segmenter.md');
        if (!fs.existsSync(promptPath)) return [];
        
        let template = fs.readFileSync(promptPath, 'utf8');

        const leadsData = leads.map(l => ({
            id: l.id,
            name: l.name,
            summary: l.aiSummary,
            behavior: l.behavioralAnalysis
        }));

        const promptContent = template
            .replace('{{briefing}}', campaign.name) 
            .replace('{{leads}}', JSON.stringify(leadsData));

        const response = await this.copilotService.askAi(promptContent, "Você é um especialista em segmentação de leads.");
        
        try {
            const cleanedResponse = response.replace(/```json|```/g, '').trim();
            const result = JSON.parse(cleanedResponse);
            return result.matches || [];
        } catch (err) {
            this.logger.error('Erro ao parsear sugestões de leads', err);
            return [];
        }
    }

    /**
     * Gera uma mensagem personalizada para le lead baseada no passo da campanha
     */
    async personalizeAction(leadId: string, campaignId: string): Promise<string> {
        const lead = await this.leadRepo.findOne({ where: { id: leadId }, relations: ['interactions'] });
        const lc = await this.leadCampaignRepo.findOne({ where: { leadId, campaignId } });
        if (!lc) return "";

        const step = await this.stepRepo.findOne({ where: { campaignId, order: lc.currentStepOrder } });

        if (!lead || !step) return "";

        const promptText = `
        Você é um vendedor de alta performance. 
        Personalize a seguinte mensagem de campanha para este lead específico.
        
        MENSAGEM BASE: "${step.contentTemplate}"
        
        DADOS DO LEAD:
        Nome: ${lead.name}
        Empresa: ${lead.company}
        Resumo IA: ${lead.aiSummary}
        Histórico Recente: ${JSON.stringify(lead.interactions?.slice(-3) || [])}
        
        REGRAS:
        1. Mantenha o objetivo da mensagem base.
        2. Seja extremamente natural e consultivo.
        3. Use o nome do lead.
        4. Retorne APENAS o texto da mensagem final.
        `;

        return this.copilotService.askAi(promptText, "Você é um mestre em copywriting de vendas.");
    }

    /**
     * Registra a execução de uma ação e avança o lead na régua
     */
    async completeAction(leadId: string, campaignId: string, content?: string): Promise<void> {
        const lc = await this.leadCampaignRepo.findOne({ 
            where: { leadId, campaignId }, 
            relations: ['campaign', 'campaign.steps'] 
        });
        if (!lc) return;

        const nextStepOrder = lc.currentStepOrder + 1;
        const nextStep = lc.campaign.steps.find(s => s.order === nextStepOrder);

        // REGISTRAR NA TIMELINE (Fazer ANTES de avançar para garantir que pegamos o step atual se necessário, 
        // ou usar o order correto)
        const currentStep = lc.campaign.steps.find(s => s.order === lc.currentStepOrder);
        if (currentStep) {
            const interaction = new Interaction();
            interaction.leadId = leadId;
            interaction.type = currentStep.channel as any;
            interaction.content = content || `[Campanha: ${lc.campaign.name}] Ação executada: ${currentStep.contentTemplate}`;
            await this.interactionRepo.save(interaction);
        }

        if (nextStep) {
            lc.currentStepOrder = nextStepOrder;
            lc.targetDate = this.calculateTargetDate(new Date(), nextStep.waitTime || 'Imediato');
        } else {
            lc.status = LeadCampaignStatus.COMPLETED;
        }

        await this.leadCampaignRepo.save(lc);
    }

    /**
     * Busca todas as ações que estão com a targetDate vencida na base toda
     */
    async getOverdueActions(): Promise<any[]> {
        const overdue = await this.leadCampaignRepo.find({
            where: { 
                status: LeadCampaignStatus.ACTIVE,
                targetDate: LessThanOrEqual(new Date())
            },
            relations: ['lead', 'campaign'],
            order: { targetDate: 'ASC' }
        });

        const results: any[] = [];
        for (const lc of overdue) {
            const step = await this.stepRepo.findOne({
                where: { campaignId: lc.campaignId, order: lc.currentStepOrder }
            });

            if (step) {
                results.push({
                    leadId: lc.leadId,
                    leadName: lc.lead.name,
                    campaignTitle: lc.campaign.name,
                    actionType: step.channel,
                    targetDate: lc.targetDate,
                    content: step.contentTemplate
                });
            }
        }

        return results;
    }
}
