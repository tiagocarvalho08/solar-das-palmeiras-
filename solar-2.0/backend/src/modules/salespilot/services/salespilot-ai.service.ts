import { Injectable, Logger, NotFoundException, OnModuleInit, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan } from 'typeorm';
import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';
import { Lead } from '../entities/lead.entity';
import { Interaction, InteractionType } from '../entities/interaction.entity';
import { Task, TaskPriority, TaskStatus } from '../entities/task.entity';
import { ConfigurationService } from '../../configuration/configuration.service';

@Injectable()
export class SalesPilotAiService implements OnModuleInit {
    private readonly logger = new Logger(SalesPilotAiService.name);

    constructor(
        @InjectRepository(Lead)
        private readonly leadRepository: Repository<Lead>,
        @InjectRepository(Interaction)
        private readonly interactionRepository: Repository<Interaction>,
        @InjectRepository(Task)
        private readonly taskRepository: Repository<Task>,
        private readonly configService: ConfigurationService,
    ) {}

    async onModuleInit() {
        // As configurações agora são gerenciadas centralizadamente no CopilotService (módulo 'salespilot')
    }

    /**
     * Resolve o prompt de forma hierárquica: Módulo Configuration > Arquivo .md
     */
    private async getPrompt(configKey: string, fileName: string): Promise<string> {
        let prompt = await this.configService.getValue('salespilot', configKey);
        
        if (!prompt || prompt.trim() === '') {
            try {
                const promptPath = path.join(process.cwd(), 'dist', 'modules', 'salespilot', 'prompts', fileName);
                const fallbackPath = path.join(__dirname, '..', 'prompts', fileName);
                const finalPath = fs.existsSync(promptPath) ? promptPath : fallbackPath;
                
                if (fs.existsSync(finalPath)) {
                    prompt = fs.readFileSync(finalPath, 'utf-8');
                } else {
                    this.logger.error(`Prompt file not found: ${finalPath}`);
                    prompt = 'Você é um assistente de vendas. Processe os dados fornecidos.';
                }
            } catch (e) {
                this.logger.error(`Error reading prompt file ${fileName}:`, e.message);
                prompt = 'Você é um assistente de vendas. Processe os dados fornecidos.';
            }
        }
        return prompt;
    }

    private async callOpenAI(systemPrompt: string, userMessage: string, jsonMode = true) {
        let apiKey = await this.configService.getValue('salespilot', 'openai_api_key');
        if (!apiKey) apiKey = process.env.OPENAI_API_KEY;

        const model = await this.configService.getValue('salespilot', 'openai_model') || 'gpt-4o-mini';

        if (!apiKey || apiKey.trim() === '') {
            this.logger.error('OpenAI API Key is missing. Please set OPENAI_API_KEY in .env or configure it in the Admin Panel (SalesPilot AI configuration).');
            throw new BadRequestException('Chave da API OpenAI não configurada. Por favor, configure-a no painel administrativo.');
        }

        try {
            const response = await axios.post(
                'https://api.openai.com/v1/chat/completions',
                {
                    model,
                    messages: [
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: userMessage }
                    ],
                    response_format: jsonMode ? { type: "json_object" } : undefined,
                    max_tokens: 2000,
                    temperature: 0.3
                },
                {
                    headers: {
                        'Authorization': `Bearer ${apiKey}`,
                        'Content-Type': 'application/json'
                    }
                }
            );

            return response.data.choices[0].message.content;
        } catch (error) {
            this.logger.error('Error calling OpenAI:', error.response?.data || error.message);
            throw new Error('Falha na comunicação com a inteligência artificial.');
        }
    }

    /**
     * Processa uma ata de reunião para identificar lead e tarefas
     */
    async processMinute(minuteText: string, userId: string) {
        // 1. Buscar leads ativos para contexto
        const leads = await this.leadRepository.find({
            where: { responsibleId: userId },
            select: ['id', 'name', 'company', 'aiSummary', 'status']
        });

        const leadsContext = JSON.stringify(leads.map(l => ({
            id: l.id,
            name: l.name,
            company: l.company,
            summary: l.aiSummary,
            status: l.status
        })));

        // 2. Resolver prompt
        let systemPrompt = await this.getPrompt('minute_processing_prompt', 'minute-processing.md');
        systemPrompt = systemPrompt
            .replace('{{LEADS_LIST}}', leadsContext)
            .replace('{{MINUTE_TEXT}}', minuteText);

        const userMessage = `Processe a ata fornecida acima e retorne o JSON estruturado conforme o esquema.`;

        // 3. Chamar IA
        const aiResponse = await this.callOpenAI(systemPrompt, userMessage);
        const result = JSON.parse(aiResponse);

        return result;
    }

    /**
     * Atualiza o resumo estratégico do lead (Sincronização Delta)
     */
    async updateLeadSummary(leadId: string) {
        const lead = await this.leadRepository.findOne({ where: { id: leadId } });
        if (!lead) throw new NotFoundException('Lead não encontrado');

        // 1. Buscar novos eventos após a última atualização
        const query: any = { leadId: lead.id };
        if (lead.summaryUpdatedAt) {
            query.createdAt = MoreThan(lead.summaryUpdatedAt);
        }

        const newEvents = await this.interactionRepository.find({
            where: query,
            order: { createdAt: 'ASC' }
        });

        if (newEvents.length === 0) return lead.aiSummary;

        const eventsJson = JSON.stringify(newEvents.map(e => ({
            type: e.type,
            content: e.content,
            date: e.createdAt
        })));

        // 2. Resolver prompt
        let systemPrompt = await this.getPrompt('lead_summarization_prompt', 'lead-summarization.md');
        systemPrompt = systemPrompt
            .replace('{{LEAD_NAME}}', lead.name)
            .replace('{{LEAD_COMPANY}}', lead.company || 'Não informada')
            .replace('{{LEAD_STATUS}}', lead.status)
            .replace('{{CURRENT_SUMMARY}}', lead.aiSummary || 'Nenhum resumo anterior disponível.')
            .replace('{{NEW_EVENTS_JSON}}', eventsJson);

        const userMessage = `Processe a atualização do resumo estratégico com base nos novos eventos fornecidos no contexto.`;

        // 3. Chamar IA (Modo texto para o resumo)
        const newSummary = await this.callOpenAI(systemPrompt, userMessage, false);

        // 4. Persistir
        lead.aiSummary = newSummary;
        lead.summaryUpdatedAt = new Date();
        await this.leadRepository.save(lead);

        return newSummary;
    }

    /**
     * Confirma e salva as sugestões geradas pela IA (Lead + Tarefas)
     */
    async confirmAiSuggestions(userId: string, data: { leadMatch: any, suggestedTasks: any[], minuteText: string, interactionType?: string }) {
        const { leadMatch, suggestedTasks, minuteText, interactionType } = data;
        
        // 1. Se houver um lead identificado, registrar a interação
        if (leadMatch?.id) {
            const interaction = this.interactionRepository.create({
                leadId: leadMatch.id,
                type: (interactionType as any) || InteractionType.MEETING_MINUTES,
                content: interactionType === 'NOTE' 
                    ? minuteText 
                    : `Ata/Comando processado via Copilot IA: \n\n${minuteText}`,
                metadata: JSON.stringify({ aiProcessed: true })
            });
            await this.interactionRepository.save(interaction);
        }

        // 2. Criar tarefas sugeridas
        const createdTasks: Task[] = [];
        for (const st of suggestedTasks) {
            const task = this.taskRepository.create({
                leadId: leadMatch?.id,
                userId: userId || null,
                title: st.title,
                description: st.description,
                dueDate: st.dueDate ? new Date(st.dueDate) : undefined,
                priority: TaskPriority.MEDIUM,
                status: TaskStatus.PENDING
            });
            createdTasks.push(await this.taskRepository.save(task));
        }

        return { success: true, tasks: createdTasks };
    }

    /**
     * Salva manualmente um resumo editado pelo usuário
     */
    async saveManualSummary(leadId: string, summary: string) {
        const lead = await this.leadRepository.findOne({ where: { id: leadId } });
        if (!lead) throw new NotFoundException('Lead não encontrado');

        lead.aiSummary = summary;
        lead.summaryUpdatedAt = new Date(); // Marcamos agora para que a IA só processe eventos futuros
        return this.leadRepository.save(lead);
    }
}
