import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import axios from 'axios';
import * as fs from 'fs';
import * as path from 'path';

import { AiAssessmentParticipant } from './entities/ai-assessment-participant.entity';
import { AiAssessmentMessage } from './entities/ai-assessment-message.entity';
import { RegisterParticipantDto } from './dto/register-participant.dto';
import { EmailService } from '../email/email.service';
import { ConfigurationService } from '../configuration/configuration.service';

@Injectable()
export class AiAssessmentService {
    private readonly logger = new Logger(AiAssessmentService.name);

    constructor(
        @InjectRepository(AiAssessmentParticipant)
        private readonly participantRepository: Repository<AiAssessmentParticipant>,
        @InjectRepository(AiAssessmentMessage)
        private readonly messageRepository: Repository<AiAssessmentMessage>,
        private readonly emailService: EmailService,
        private readonly configService: ConfigurationService,
    ) { }

    async registerParticipant(dto: RegisterParticipantDto) {
        const token = uuidv4();
        const participant = this.participantRepository.create({
            ...dto,
            token,
        });
        await this.participantRepository.save(participant);

        const assessmentUrl = `${process.env.FRONTEND_URL || 'http://localhost:3001'}/assessment/interview?token=${token}`;
        
        // Disparo assíncrono do e-mail
        const bodyText = `Olá ${dto.name},<br><br>Seu acesso para a Entrevista de Avaliação (AI Assessment) foi gerado com sucesso.<br><br><a href="${assessmentUrl}">Clique aqui para acessar sua entrevista</a><br><br>Boa sorte!`;
        
        await this.emailService.sendEmail(
            dto.email,
            'Seu Acesso: AI Assessment',
            '',
            { body: bodyText }
        ).catch(err => {
            this.logger.error(`Erro ao enviar e-mail para ${dto.email}: ${err.message}`);
            // Não quebramos o fluxo do front, o fallback foi registrado no log
        });

        return { success: true, message: 'Participante registrado e e-mail enviado.', token }; // Retornando token p/ testes locais
    }

    async getParticipantByToken(token: string) {
        const participant = await this.participantRepository.findOne({ where: { token } });
        if (!participant) {
            throw new NotFoundException('Token inválido ou não encontrado.');
        }

        const history = await this.messageRepository.find({
            where: { participantId: participant.id },
            order: { createdAt: 'ASC' }
        });

        return { participant, history };
    }

    async updateParticipant(id: string, dto: Partial<RegisterParticipantDto>) {
        await this.participantRepository.update(id, dto);
        return this.participantRepository.findOne({ where: { id } });
    }

    async chatInteraction(participantId: string, userMessage: string) {
        const participant = await this.participantRepository.findOne({ where: { id: participantId } });
        if (!participant) throw new NotFoundException('Participante não encontrado');

        // Salvar mensagem do usuário
        const userMsg = this.messageRepository.create({
            participantId,
            role: 'user',
            content: userMessage
        });
        await this.messageRepository.save(userMsg);

        // Buscar histórico para contexto (últimas 15 mensagens para economizar tokens)
        const historyData = await this.messageRepository.find({
            where: { participantId },
            order: { createdAt: 'DESC' },
            take: 15
        });

        // Reverter para que fiquem em ordem cronológica para a OpenAI
        const history = historyData.reverse();

        // Configuração OpenAI
        let apiKey = await this.configService.getValue('ai_assessment', 'openai_api_key');
        if (!apiKey) apiKey = await this.configService.getValue('kanban', 'openai_api_key');
        if (!apiKey) apiKey = process.env.OPENAI_API_KEY;

        const model = await this.configService.getValue('ai_assessment', 'openai_model') || 
                      await this.configService.getValue('kanban', 'openai_model') || 
                      'gpt-4o';
                      
        const baseUrl = await this.configService.getValue('ai_assessment', 'openai_base_url') || 
                        await this.configService.getValue('kanban', 'openai_base_url') || 
                        'https://api.openai.com/v1';

        if (!apiKey) {
            this.logger.error('Chave da OpenAI não encontrada');
            return { 
                message: "O sistema de IA está temporariamente offline (chave de API ausente).",
                interaction: { type: "none" }
            };
        }

        // Carregar prompt do sistema
        let systemPrompt = await this.configService.getValue('ai_assessment', 'openai_system_prompt');
        
        if (!systemPrompt) {
            try {
                const promptPath = path.join(process.cwd(), 'dist', 'modules', 'ai-assessment', 'prompt.md');
                const fallbackPath = path.join(__dirname, 'prompt.md');
                const finalPath = fs.existsSync(promptPath) ? promptPath : fallbackPath;
                
                systemPrompt = fs.readFileSync(finalPath, 'utf-8');
            } catch (e) {
                this.logger.error('Erro ao ler prompt.md', e.message);
                systemPrompt = 'Você é um especialista em implantação de IA. Responda sempre em JSON estruturado.';
            }
        }

        // Substituir variáveis independente da origem do prompt
        systemPrompt = systemPrompt
            .replace('{{name}}', participant.name || 'Candidato')
            .replace('{{department}}', participant.department || 'Não informado')
            .replace('{{role}}', participant.role || 'Não informado');

        const messages = [
            { role: 'system', content: systemPrompt },
            ...history.slice(-8).map(m => ({
                role: m.role === 'ai' ? 'assistant' : 'user',
                content: m.content
            }))
        ];

        let aiResponseContent = '';
        try {
            this.logger.debug(`Chamando OpenAI com modelo ${model} e ${messages.length} mensagens`);
            
            const response = await axios.post(
                `${baseUrl}/chat/completions`,
                {
                    model,
                    messages,
                    response_format: { type: "json_object" },
                    max_tokens: 1500
                },
                {
                    headers: {
                        'Authorization': `Bearer ${apiKey}`,
                        'Content-Type': 'application/json'
                    }
                }
            );

            aiResponseContent = response.data.choices[0].message.content;
        } catch (error) {
            this.logger.error('Erro na chamada da OpenAI');
            if (error.response) {
                this.logger.error(`Status: ${error.response.status}`);
                this.logger.error(`Dados: ${JSON.stringify(error.response.data)}`);
                
                // Tratar Rate Limit de forma amigável
                if (error.response.status === 429 || error.response.data?.error?.code === 'rate_limit_exceeded') {
                    return {
                        message: "Ops! Recebi muitas respostas ao mesmo tempo e precisei de um fôlego. 😅\n\n**Por favor, aguarde uns 10 segundos e tente enviar sua última mensagem novamente.**",
                        interaction: { type: "none" }
                    };
                }
            }
            
            return { 
                message: "Houve um problema de comunicação com a minha rede neural. Podemos tentar novamente?",
                interaction: { type: "none" }
            };
        }

        // Salvar resposta da IA
        const aiMsg = this.messageRepository.create({
            participantId,
            role: 'ai',
            content: aiResponseContent
        });
        await this.messageRepository.save(aiMsg);

        // Validar se o JSON é parseável
        let parsedResult;
        try {
            parsedResult = JSON.parse(aiResponseContent);
        } catch (e) {
            this.logger.error('IA não retornou JSON válido', aiResponseContent);
            parsedResult = { message: aiResponseContent };
        }

        return parsedResult;
    }
}
