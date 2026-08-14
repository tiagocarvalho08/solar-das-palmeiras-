import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { ConfigurationService } from '../../configuration/configuration.service';
import { DumontOrchestratorService } from '../../dumont/dumont.orchestrator.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Task, TaskStatus, TaskPriority } from '../entities/task.entity';
import { Lead } from '../entities/lead.entity';

@Injectable()
export class CopilotService implements OnModuleInit {
    private readonly logger = new Logger(CopilotService.name);

    constructor(
        private readonly configService: ConfigurationService,
        private readonly dumontService: DumontOrchestratorService,
        @InjectRepository(Task)
        private taskRepo: Repository<Task>,
        @InjectRepository(Lead)
        private leadRepo: Repository<Lead>,
    ) {}

    onModuleInit() {
        this.configService.registerModule({
            key: 'salespilot',
            labelI18nKey: 'salespilot:config.title',
            icon: 'Zap',
            items: [
                {
                    key: 'openai_api_key',
                    type: 'password',
                    labelI18nKey: 'salespilot:config.openai_key',
                    descriptionI18nKey: 'salespilot:config.openai_key_desc',
                    scope: 'GLOBAL'
                },
                {
                    key: 'openai_model',
                    type: 'text',
                    labelI18nKey: 'salespilot:config.openai_model',
                    defaultValue: 'gpt-4o-mini',
                    scope: 'GLOBAL'
                },
                {
                    key: 'minute_processing_prompt',
                    type: 'textarea',
                    labelI18nKey: 'salespilot:config.minute_prompt',
                    defaultValue: '',
                    scope: 'GLOBAL'
                },
                {
                    key: 'lead_summarization_prompt',
                    type: 'textarea',
                    labelI18nKey: 'salespilot:config.summary_prompt',
                    defaultValue: '',
                    scope: 'GLOBAL'
                }
            ]
        });
    }

    async generateDailyTasks(userId: string): Promise<Task[]> {
        this.logger.log(`Gerando tarefas diárias para o usuário ${userId}`);
        
        // Simulação de lógica de IA: Buscar leads quentes sem interação recente
        const hotLeads = await this.leadRepo.find({
            where: { responsibleId: userId },
            order: { updatedAt: 'ASC' },
            take: 5
        });

        const tasks: Task[] = [];
        for (const lead of hotLeads) {
            const task = this.taskRepo.create({
                leadId: lead.id,
                userId,
                title: `Seguimento: ${lead.name}`,
                description: `IA sugere contato para verificar interesse após período de silêncio.`,
                priority: TaskPriority.HIGH,
                dueDate: new Date(),
            });
            tasks.push(await this.taskRepo.save(task));
        }

        return tasks;
    }

    async chat(history: string): Promise<string> {
        try {
            const promptPath = path.join(__dirname, '..', 'prompts', 'campaign-briefing.md');
            if (!fs.existsSync(promptPath)) throw new Error('Prompt de briefing não encontrado');

            let template = fs.readFileSync(promptPath, 'utf8');
            const prompt = template.replace('{{history}}', history);

            return this.askAi(prompt, "Você é o Dumont, um assistente de vendas consultivo.");
        } catch (err) {
            this.logger.error('Falha no chat do Dumont', err);
            return "Desculpe, tive um problema ao processar sua mensagem. Podemos tentar novamente?";
        }
    }

    async refineMessage(originalText: string, guidance: string): Promise<string> {
        return this.askAi(
            `Refine este texto: "${originalText}". \nOrientação do usuário: ${guidance}`,
            `Você é o Dumont, um assistente de vendas de elite. Seu objetivo é refinar mensagens de vendas para torná-las mais eficazes. Sempre responda apenas com o texto refinado, sem explicações adicionais.`
        );
    }

    async generateCampaign(briefing: string): Promise<any> {
        this.logger.log(`Gerando estrutura de campanha para: ${briefing.substring(0, 30)}...`);
        
        try {
            const promptPath = path.join(__dirname, '..', 'prompts', 'campaign-generator.md');
            if (!fs.existsSync(promptPath)) throw new Error('Prompt de campanha não encontrado');

            let template = fs.readFileSync(promptPath, 'utf8');
            const prompt = template.replace('{{briefing}}', briefing);

            const aiResponse = await this.askAi(prompt, "Você é um estrategista de vendas que responde apenas em JSON.");
            const cleanJson = aiResponse.replace(/```json|```/g, '').trim();
            return JSON.parse(cleanJson);
        } catch (err) {
            this.logger.error('Falha ao gerar campanha via IA', err);
            throw err;
        }
    }

    async askAi(prompt: string, systemPrompt: string = 'Você é um assistente de vendas prestativo.'): Promise<string> {
        const apiKey = await this.configService.getValue('salespilot', 'openai_api_key');
        const finalApiKey = apiKey || await this.configService.getValue('kanban', 'openai_api_key');
        const baseUrl = await this.configService.getValue('kanban', 'openai_base_url') || 'https://api.openai.com/v1';
        const model = await this.configService.getValue('kanban', 'openai_model') || 'gpt-4o';

        if (!finalApiKey) {
            this.logger.warn('Chave de API OpenAI não encontrada.');
            return `Olá! Sou o Dumont. Para começarmos a trabalhar de verdade, você precisa configurar a chave da OpenAI nas configurações do sistema. Enquanto isso, estou aqui para te ajudar com a estrutura geral!`;
        }

        try {
            const response = await fetch(`${baseUrl}/chat/completions`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${finalApiKey}`
                },
                body: JSON.stringify({
                    model: model,
                    messages: [
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: prompt }
                    ],
                    temperature: 0.7
                })
            });

            if (!response.ok) {
                const error = await response.text();
                throw new Error(`Erro na API OpenAI: ${error}`);
            }

            const data = await response.json();
            return data.choices?.[0]?.message?.content || '';

        } catch (err) {
            this.logger.error('Falha na chamada de IA', err);
            return `[Erro na IA]: ${err.message}`;
        }
    }
}
