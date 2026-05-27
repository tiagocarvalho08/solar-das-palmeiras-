import { Injectable, Logger } from '@nestjs/common';
import { IDumontStep, StepResult } from './step.interface';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DumontStep } from '../entities/dumont-step.entity';
import { DumontWorkflow } from '../entities/dumont-workflow.entity';
import { DumontChatMessage } from '../entities/dumont-chat-message.entity';
import { ConfigurationService } from '../../configuration/configuration.service';
import { AuditService } from '../../audit/audit.service';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class AIStep implements IDumontStep {
    private readonly logger = new Logger(AIStep.name);

    constructor(
        @InjectRepository(DumontStep)
        private stepRepo: Repository<DumontStep>,
        @InjectRepository(DumontWorkflow)
        private workflowRepo: Repository<DumontWorkflow>,
        @InjectRepository(DumontChatMessage)
        private chatRepo: Repository<DumontChatMessage>,
        private configService: ConfigurationService,
        private auditService: AuditService,
    ) {}

    async execute(workflowId: string, inputData: any): Promise<StepResult> {
        this.logger.log(`Iniciando execução do AIStep para o workflow ${workflowId}`);

        try {
            // 1. Obter o workflow e seu estado atual
            const workflow = await this.workflowRepo.findOne({ where: { id: workflowId } });
            if (!workflow) {
                throw new Error(`Workflow ${workflowId} não encontrado.`);
            }

            const stepId = workflow.current_step_id;
            if (!stepId) {
                throw new Error(`Nenhum step atual associado ao workflow ${workflowId}.`);
            }

            // 2. Obter a definição do step
            const step = await this.stepRepo.findOne({ where: { id: stepId } });
            if (!step) {
                throw new Error(`Definição do step ${stepId} não encontrada.`);
            }

            // 3. Resolver a pasta de prompts e ler o arquivo correspondente de manual_md
            const promptFilename = step.manual_md || 'entendendo_demanda.md';
            let promptsDir = path.join(__dirname, '..', 'prompts');
            
            if (!fs.existsSync(promptsDir)) {
                // Tentar encontrar na pasta src em desenvolvimento
                const srcPath = path.join(process.cwd(), 'src', 'modules', 'dumont', 'prompts');
                if (fs.existsSync(srcPath)) {
                    promptsDir = srcPath;
                }
            }

            const promptFilePath = path.join(promptsDir, promptFilename);
            let systemPrompt = '';

            if (fs.existsSync(promptFilePath)) {
                systemPrompt = fs.readFileSync(promptFilePath, 'utf8');
                this.logger.log(`Prompt carregado com sucesso do arquivo: ${promptFilename}`);
            } else {
                this.logger.warn(`Arquivo de prompt ${promptFilename} não encontrado em ${promptsDir}. Utilizando prompt padrão.`);
                systemPrompt = `Você é o Dumont, um assistente virtual experiente de orquestração técnica. 
                Por favor, atenda à demanda do usuário com profissionalismo.`;
            }

            // 4. Consolidar o histórico cronológico de conversas
            const messages = await this.chatRepo.find({
                where: { workflow_id: workflowId },
                order: { created_at: 'ASC' },
            });

            const chatHistory = messages
                .map(msg => `${msg.sender === 'user' ? 'Usuário' : 'Dumont'}: ${msg.content}`)
                .join('\n');

            // 5. Configurar chaves e parâmetros da API OpenAI
            let apiKey = await this.configService.getValue('dumont', 'openai_api_key');
            if (!apiKey) apiKey = await this.configService.getValue('salespilot', 'openai_api_key');
            
            const finalApiKey = apiKey || await this.configService.getValue('kanban', 'openai_api_key') || process.env.OPENAI_API_KEY;
            const baseUrl = await this.configService.getValue('dumont', 'openai_base_url') || await this.configService.getValue('kanban', 'openai_base_url') || 'https://api.openai.com/v1';
            const model = await this.configService.getValue('dumont', 'openai_model') || await this.configService.getValue('kanban', 'openai_model') || 'gpt-4o-mini';

            if (!finalApiKey) {
                this.logger.error('Chave de API OpenAI não encontrada no banco ou nas variáveis de ambiente.');
                throw new Error('Chave da OpenAI não configurada no painel administrativo do sistema.');
            }

            // 6. Preparar o prompt final e chamar a OpenAI
            this.logger.log(`Chamando OpenAI (${model}) para processar etapa do Dumont...`);
            const debugEnabledStr = await this.configService.getValue('dumont', 'openai_debug_enabled');
            const debugEnabled = debugEnabledStr === 'true';

            if (debugEnabled) {
                this.logger.debug(`[AI Request] System Prompt: ${systemPrompt}`);
                this.logger.debug(`[AI Request] Chat History:\n${chatHistory}`);
            }
            
            const visionInstruction = "\n\nIMPORTANTE: Você POSSUI suporte nativo a visão computacional. As imagens enviadas pelo usuário foram convertidas e anexadas no final desta mensagem. Você DEVE analisá-las detalhadamente (ler textos, descrever telas, etc.) e nunca dizer que não pode ver imagens.";

            const finalUserContent: any[] = [
                {
                    type: 'text',
                    text: `Aqui está o histórico completo do atendimento:\n\n${chatHistory}\n\nPor favor, responda à última interação do usuário com base no histórico acima e nas instruções da etapa.${visionInstruction}`
                }
            ];

            messages.forEach(msg => {
                if (msg.metadata?.attachments && Array.isArray(msg.metadata.attachments)) {
                    msg.metadata.attachments.forEach((att: any) => {
                        if (att.mime?.startsWith('image/')) {
                            finalUserContent.push({
                                type: 'image_url',
                                image_url: { url: att.data }
                            });
                        }
                    });
                } else if (msg.metadata?.attachment?.mime?.startsWith('image/')) {
                    // Mantém compatibilidade com mensagens anteriores (legacy)
                    finalUserContent.push({
                        type: 'image_url',
                        image_url: { url: msg.metadata.attachment.data }
                    });
                }
            });

            const response = await fetch(`${baseUrl}/chat/completions`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${finalApiKey}`,
                },
                body: JSON.stringify({
                    model: model,
                    messages: [
                        { role: 'system', content: systemPrompt },
                        { role: 'user', content: finalUserContent }
                    ],
                    temperature: 0.7,
                    response_format: { type: 'json_object' }
                }),
            });

            if (!response.ok) {
                const errText = await response.text();
                this.logger.error(`Erro na chamada da OpenAI: ${errText}`);
                throw new Error(`Erro na chamada da OpenAI: ${response.status} - ${errText}`);
            }

            const data = await response.json();
            const aiResponse = data.choices?.[0]?.message?.content || '';

            if (!aiResponse) {
                throw new Error('Retorno vazio recebido da API da OpenAI.');
            }

            this.logger.debug(`[AI Response] Raw Content:\n${aiResponse}`);

            // 7. Parse da resposta para tentar extrair JSON
            let parsedResponse: any = null;
            try {
                // Tentar limpar blocos markdown do retorno se a IA colocar
                const cleanJson = aiResponse.replace(/```json/gi, '').replace(/```/g, '').trim();
                parsedResponse = JSON.parse(cleanJson);
                this.logger.log(`Resposta da IA parseada como JSON com sucesso.`);
            } catch (e) {
                this.logger.warn(`Resposta da IA não é um JSON válido. Tratando como texto livre.`);
            }

            // 8. Processar os artefatos se existirem
            if (parsedResponse && parsedResponse.artifacts && Array.isArray(parsedResponse.artifacts)) {
                for (const artifact of parsedResponse.artifacts) {
                    const botMessage = this.chatRepo.create({
                        workflow_id: workflowId,
                        sender: 'bot',
                        content: artifact.content,
                        metadata: { type: artifact.type }
                    });
                    await this.chatRepo.save(botMessage);
                }
            } else {
                // Se não for JSON, salva como texto puro
                const botMessage = this.chatRepo.create({
                    workflow_id: workflowId,
                    sender: 'bot',
                    content: aiResponse,
                });
                await this.chatRepo.save(botMessage);
            }

            // 9. Verificar flag stayInStep para determinar conclusão do step
            if (parsedResponse && parsedResponse.stayInStep) {
                this.logger.log(`A IA solicitou wait (stayInStep = true). Pausando o fluxo.`);
                return {
                    success: false,
                    waitReason: 'USER_INPUT',
                    status: 'SUSPENDED' as any, // Sinaliza para o orquestrador que deve liberar o chat
                    outputData: parsedResponse
                };
            }

            // 10. Retornar resultado da execução com sucesso
            return {
                success: true,
                outputData: parsedResponse || { [step.key || `step_${step.id}`]: aiResponse },
            };

        } catch (error) {
            this.logger.error(`Falha técnica na execução do AIStep: ${error.message}`);
            
            // Auditar erro técnico
            if (this.auditService) {
                await this.auditService.registerEvent({
                    operation: 'DUMONT_AI_ERROR',
                    moduleName: 'Dumont',
                    correlationId: workflowId,
                    detail: {
                        error: error.message,
                        stack: error.stack,
                    }
                }).catch(e => this.logger.error('Falha ao registrar audit do erro AI', e));
            }

            return {
                success: false,
                message: `[Aviso do Sistema] Ocorreu uma interrupção técnica ao consultar a Inteligência Artificial (ex: limite de uso atingido ou indisponibilidade). O erro técnico foi registrado para nossa equipe de engenharia. Por favor, tente novamente em alguns instantes.`,
            };
        }
    }
}
