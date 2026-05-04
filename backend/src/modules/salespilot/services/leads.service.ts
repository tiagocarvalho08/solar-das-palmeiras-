import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as fs from 'fs';
import * as path from 'path';
import { CopilotService } from './copilot.service';
import { Lead, LeadStatus } from '../entities/lead.entity';
import { Interaction, InteractionType } from '../entities/interaction.entity';
import { LeadProduct } from '../entities/lead-product.entity';

@Injectable()
export class LeadsService {
    constructor(
        @InjectRepository(Lead)
        private leadRepo: Repository<Lead>,
        @InjectRepository(Interaction)
        private interactionRepo: Repository<Interaction>,
        @InjectRepository(LeadProduct)
        private productRepo: Repository<LeadProduct>,
        private readonly copilotService: CopilotService,
    ) {}

    async create(data: Partial<Lead>): Promise<Lead> {
        const lead = this.leadRepo.create(data);
        const savedLead = await this.leadRepo.save(lead);

        // Registro inicial na timeline
        const interaction = new Interaction();
        interaction.leadId = savedLead.id;
        interaction.type = InteractionType.NOTE;
        interaction.content = 'Lead criado no sistema.';
        await this.interactionRepo.save(interaction);

        return savedLead;
    }

    async findAll(): Promise<Lead[]> {
        return this.leadRepo.find({
            relations: ['responsible', 'products'],
            order: { createdAt: 'DESC' }
        });
    }

    async findOne(id: string): Promise<Lead> {
        const lead = await this.leadRepo.findOne({
            where: { id },
            relations: ['responsible', 'interactions', 'products']
        });
        if (!lead) throw new NotFoundException('Lead não encontrado');
        return lead;
    }

    async addInteraction(leadId: string, type: InteractionType, content: string, metadata?: any): Promise<Interaction> {
        // 1. Criar e Salvar a Interação (Instanciação direta para evitar erro de inferência TS)
        const interaction = new Interaction();
        interaction.leadId = leadId;
        interaction.type = type;
        interaction.content = content;
        interaction.metadata = metadata ? JSON.stringify(metadata) : undefined;
        
        const savedInteraction = await this.interactionRepo.save(interaction);

        // 2. Se for NEGOCIAÇÃO ou GANHO, atualizar o valor financeiro do Lead
        if ((type === InteractionType.NEGOTIATION || type === InteractionType.WON) && metadata?.value) {
            const lead = await this.findOne(leadId);
            const currentValue = Number(lead.negotiationValue) || 0;
            const newValue = currentValue + Number(metadata.value);
            const updateData: any = { negotiationValue: newValue };
            
            if (type === InteractionType.WON) {
                updateData.status = LeadStatus.WON;
                updateData.saleDate = metadata.saleDate ? new Date(metadata.saleDate) : new Date();
            }
            
            await this.leadRepo.update(leadId, updateData);
        }

        // 3. Gerar resumo IA (apenas para interações relevantes que não sejam notas simples)
        if (type !== InteractionType.NOTE) {
            await this.generateAiSummary(leadId);
        }

        return savedInteraction;
    }

    async update(id: string, data: Partial<Lead>): Promise<void> {
        await this.leadRepo.update(id, data);
    }

    async updateStatus(id: string, newStatus: LeadStatus): Promise<Lead> {
        const lead = await this.findOne(id);
        const oldStatus = lead.status;
        
        if (oldStatus === newStatus) return lead;

        lead.status = newStatus;
        const updatedLead = await this.leadRepo.save(lead);

        // Registrar mudança na timeline
        const interaction = new Interaction();
        interaction.leadId = id;
        interaction.type = InteractionType.NOTE;
        interaction.content = `Status alterado de ${oldStatus} para ${newStatus}.`;
        await this.interactionRepo.save(interaction);

        return updatedLead;
    }

    async setProducts(leadId: string, products: { name: string, value: number }[]): Promise<void> {
        await this.productRepo.delete({ leadId });
        const entities = products.map(p => this.productRepo.create({ ...p, leadId }));
        await this.productRepo.save(entities);
        
        // Atualiza o valor de negociação do lead com a soma dos produtos
        const totalValue = products.reduce((sum, p) => sum + Number(p.value), 0);
        await this.leadRepo.update(leadId, { negotiationValue: totalValue });
        
        await this.generateAiSummary(leadId); // Atualiza resumo pois mudou o valor/produto
    }

    async generateAiSummary(leadId: string): Promise<void> {
        const lead = await this.findOne(leadId);
        if (!lead) return;

        try {
            // 1. Carregar o Prompt do arquivo .md
            const promptPath = path.join(__dirname, '..', 'prompts', 'lead-summary.md');
            if (!fs.existsSync(promptPath)) {
                console.error(`Prompt não encontrado em: ${promptPath}`);
                return;
            }

            let promptTemplate = fs.readFileSync(promptPath, 'utf8');

            // 2. Preparar Variáveis
            const lastInteraction = lead.interactions?.[0]?.content || 'Nenhuma interação registrada.';
            const currentSummary = lead.aiSummary || 'Lead recém-criado, sem histórico resumido.';

            // 3. Substituir no Template
            const prompt = promptTemplate
                .replace('{{currentSummary}}', currentSummary)
                .replace('{{lastAction}}', lastInteraction);

            // 4. Chamar a IA
            const systemPrompt = "Você é um analista comercial de elite que responde apenas em JSON estruturado.";
            const aiResponse = await this.copilotService.askAi(prompt, systemPrompt);

            // 5. Parsear e Salvar os dados analíticos
            if (aiResponse && !aiResponse.startsWith('[Erro')) {
                try {
                    // Limpar possíveis blocos de markdown se a IA enviar
                    const cleanJson = aiResponse.replace(/```json|```/g, '').trim();
                    const data = JSON.parse(cleanJson);

                    await this.leadRepo.update(leadId, { 
                        aiSummary: data.summary || '',
                        behavioralAnalysis: data.behavioralAnalysis || '',
                        closureProbability: data.closureProbability || 0
                    });
                    
                    console.log(`[SalesPilot] Inteligência 360º atualizada para o lead ${lead.name}`);
                } catch (parseErr) {
                    console.error('Falha ao parsear JSON da IA:', aiResponse);
                }
            }
        } catch (err) {
            console.error('Erro ao gerar resumo IA:', err);
        }
    }

    async getAllTags(): Promise<string[]> {
        const leads = await this.leadRepo.find({ select: ['tags'] });
        const tagSet = new Set<string>();
        
        leads.forEach(l => {
            if (l.tags) {
                l.tags.split(',').forEach(t => tagSet.add(t.trim()));
            }
        });

        return Array.from(tagSet).filter(t => t.length > 0);
    }
}
