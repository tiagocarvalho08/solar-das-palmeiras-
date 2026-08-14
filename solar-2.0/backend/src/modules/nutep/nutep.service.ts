import { Injectable, Logger, BadRequestException, UnprocessableEntityException, BadGatewayException } from '@nestjs/common';
import { ConfigurationService } from '../configuration/configuration.service';
import { AuditService } from '../audit/audit.service';
import OpenAI from 'openai';
import * as fs from 'fs';
import * as path from 'path';

export interface ExtractedExamItem {
    data: string;
    nome: string;
    resultado: string;
    unidade: string;
    referenciaMin: string;
    referenciaMax: string;
}

export interface ExtractionResponse {
    success: boolean;
    extractedAt: string;
    pacienteLaudo?: string;
    data: ExtractedExamItem[];
}

export interface PdfInput {
    base64: string;
    filename: string;
}

@Injectable()
export class NutepService {
    private readonly logger = new Logger(NutepService.name);

    constructor(
        private readonly configService: ConfigurationService,
        private readonly auditService: AuditService,
    ) {}

    /**
     * Alias de retrocompatibilidade — delega para extractExamesFromDocuments.
     */
    async extractExamesFromImages(
        base64Images: string[],
        user: { id: string; name?: string; email?: string }
    ): Promise<ExtractionResponse> {
        return this.extractExamesFromDocuments(base64Images, [], user);
    }

    /**
     * Extrai exames bioquímicos estruturados a partir de imagens e/ou PDFs.
     * 
     * - Imagens são enviadas como `image_url` para a OpenAI Vision API.
     * - PDFs são enviados como `input_file` (suporte nativo do GPT-4o).
     */
    async extractExamesFromDocuments(
        base64Images: string[],
        pdfInputs: PdfInput[],
        user: { id: string; name?: string; email?: string }
    ): Promise<ExtractionResponse> {
        const totalDocuments = base64Images.length + pdfInputs.length;

        if (totalDocuments === 0) {
            throw new BadRequestException('Nenhum documento fornecido para extração.');
        }

        // 1. Obter API Key da OpenAI
        let apiKey = await this.configService.getValue('nutep', 'openai_api_key');
        if (!apiKey) apiKey = await this.configService.getValue('kanban', 'openai_api_key');
        if (!apiKey) apiKey = await this.configService.getValue('ai_agents', 'openai_api_key');
        if (!apiKey) apiKey = process.env.OPENAI_API_KEY;

        if (!apiKey) {
            this.logger.error('Chave de API do OpenAI não configurada no painel administrativo ou variáveis de ambiente.');
            throw new BadGatewayException('Serviço de IA temporariamente indisponível. Configuração ausente.');
        }

        // 2. Carregar o System Prompt
        let systemPrompt = '';
        try {
            // Tenta o caminho compilado (dist/) primeiro; se não existir, usa o src/ direto (modo dev com ts-node)
            const distPath = path.join(__dirname, 'prompts', 'ocr-extraction.md');
            const srcPath = path.join(__dirname, '..', '..', '..', 'src', 'modules', 'nutep', 'prompts', 'ocr-extraction.md');
            const promptPath = fs.existsSync(distPath) ? distPath : srcPath;
            systemPrompt = fs.readFileSync(promptPath, 'utf8');
        } catch (error) {
            this.logger.error(`Falha ao ler o prompt de extração em: ${error.message}`);
            throw new BadGatewayException('Falha ao inicializar o motor de extração de exames.');
        }

        // 3. Obter o modelo de IA
        let modelName = await this.configService.getValue('nutep', 'openai_model');
        if (!modelName) modelName = await this.configService.getValue('ai_agents', 'openai_model');
        if (!modelName) modelName = 'gpt-4o-mini';

        // 4. Instanciar cliente OpenAI
        const openai = new OpenAI({ apiKey });

        // 5. Montar a mensagem do usuário contendo os documentos
        const userContent: any[] = [
            { type: 'text', text: 'Analise os documentos anexados do laudo laboratorial evolutivo e faça a extração estruturada de TODOS os exames bioquímicos presentes, de acordo com o system prompt.' }
        ];

        // 5a. Adicionar imagens (tipo image_url)
        for (const img of base64Images) {
            let formattedImg = img;
            if (!img.startsWith('data:')) {
                // Se for base64 puro sem o cabeçalho data URI, assume jpeg como padrão
                formattedImg = `data:image/jpeg;base64,${img}`;
            }

            userContent.push({
                type: 'image_url',
                image_url: {
                    url: formattedImg
                }
            });
        }

        // 5b. Adicionar PDFs (tipo file — suporte nativo OpenAI Chat Completions API)
        for (const pdf of pdfInputs) {
            userContent.push({
                type: 'file',
                file: {
                    file_data: `data:application/pdf;base64,${pdf.base64}`,
                    filename: pdf.filename,
                }
            });
        }

        this.logger.log(
            `Iniciando extração OCR via OpenAI (Model: ${modelName}). ` +
            `Imagens: ${base64Images.length}, PDFs: ${pdfInputs.length}`
        );

        let response: any;
        try {
            response = await openai.chat.completions.create({
                model: modelName,
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userContent as any }
                ],
                temperature: 0.0,
                response_format: { type: 'json_object' }
            });
        } catch (openaiError: any) {
            this.logger.error(`Erro na chamada da API da OpenAI: ${openaiError.message}`);
            throw new BadGatewayException(`Falha na comunicação com a API da OpenAI: ${openaiError.message}`);
        }

        const replyContent = response.choices[0]?.message?.content || '';
        this.logger.log(`Resposta da OpenAI recebida com sucesso. Tamanho: ${replyContent.length} bytes.`);

        // 6. Parsear e estruturar o resultado
        let parsedResult: any;
        try {
            parsedResult = JSON.parse(replyContent);
        } catch (parseError) {
            this.logger.error(`Falha ao parsear o JSON retornado pela OpenAI: ${replyContent}`);
            throw new UnprocessableEntityException('A resposta retornada pela IA não pôde ser estruturada corretamente.');
        }

        // 7. Validar e mapear a resposta estruturada para o formato contratual
        const rawExames = parsedResult.exames || parsedResult.data || [];
        if (!Array.isArray(rawExames)) {
            this.logger.warn(`Estrutura de exames retornada inválida ou vazia: ${JSON.stringify(parsedResult)}`);
            throw new UnprocessableEntityException('O laudo laboratorial não pôde ser interpretado ou o documento está ilegível.');
        }

        const mappedExames: ExtractedExamItem[] = rawExames.map((item: any) => ({
            data: String(item.data || ''),
            nome: String(item.nome || ''),
            resultado: String(item.resultado || ''),
            unidade: String(item.unidade || ''),
            referenciaMin: String(item.referenciaMin !== undefined ? item.referenciaMin : ''),
            referenciaMax: String(item.referenciaMax !== undefined ? item.referenciaMax : ''),
        }));

        const pacienteLaudo = String(parsedResult.paciente || parsedResult.pacienteLaudo || parsedResult.nomePaciente || '');

        const resultResponse: ExtractionResponse = {
            success: true,
            extractedAt: new Date().toISOString(),
            pacienteLaudo,
            data: mappedExames
        };

        // 8. Log de Auditoria
        try {
            await this.auditService.logDataChange(
                'nutep_exam_extraction',
                'N/A',
                'INSERT',
                null,
                {
                    extractedCount: mappedExames.length,
                    processedImagesCount: base64Images.length,
                    processedPdfsCount: pdfInputs.length,
                    modelUsed: modelName
                },
                user
            );
        } catch (auditError: any) {
            this.logger.warn(`Falha ao registrar log de auditoria de extração Nutep: ${auditError.message}`);
        }

        return resultResponse;
    }
}

