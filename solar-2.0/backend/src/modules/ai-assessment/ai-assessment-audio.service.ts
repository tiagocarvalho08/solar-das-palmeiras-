import { Injectable, Logger, BadRequestException } from '@nestjs/common';
import axios from 'axios';
import FormData from 'form-data';
import { ConfigurationService } from '../configuration/configuration.service';

@Injectable()
export class AiAssessmentAudioService {
    private readonly logger = new Logger(AiAssessmentAudioService.name);

    constructor(private readonly configService: ConfigurationService) { }

    async transcribeAudio(file: Express.Multer.File): Promise<string> {
        this.logger.log(`Iniciando transcrição de áudio: ${file.originalname} (${file.size} bytes)`);

        let apiKey = await this.configService.getValue('ai_assessment', 'openai_api_key');
        if (!apiKey) apiKey = await this.configService.getValue('kanban', 'openai_api_key');
        if (!apiKey) apiKey = process.env.OPENAI_API_KEY;

        const baseUrl = await this.configService.getValue('ai_assessment', 'openai_base_url') || 
                        await this.configService.getValue('kanban', 'openai_base_url') || 
                        'https://api.openai.com/v1';

        if (!apiKey) {
            this.logger.error('Chave da OpenAI não encontrada para transcrição');
            throw new BadRequestException('Configuração de IA ausente.');
        }

        const formData = new FormData();
        formData.append('file', file.buffer, {
            filename: file.originalname || 'audio.webm',
            contentType: file.mimetype,
        });
        formData.append('model', 'whisper-1');
        formData.append('language', 'pt');

        try {
            const response = await axios.post(
                `${baseUrl}/audio/transcriptions`,
                formData,
                {
                    headers: {
                        ...formData.getHeaders(),
                        'Authorization': `Bearer ${apiKey}`,
                    },
                    maxContentLength: Infinity,
                    maxBodyLength: Infinity,
                },
            );

            this.logger.log('Transcrição concluída com sucesso');
            return response.data.text;
        } catch (error) {
            this.logger.error('Erro na chamada do Whisper API');
            if (error.response) {
                this.logger.error(`Status: ${error.response.status}`);
                this.logger.error(`Dados: ${JSON.stringify(error.response.data)}`);
            } else {
                this.logger.error(error.message);
            }
            throw new BadRequestException('Erro ao processar áudio. Tente novamente.');
        }
    }
}
