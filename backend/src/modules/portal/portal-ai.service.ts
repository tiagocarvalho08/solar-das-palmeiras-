import { Injectable, Logger } from '@nestjs/common';
import { ConfigurationService } from '../configuration/configuration.service';
import axios from 'axios';
import * as https from 'https';

@Injectable()
export class PortalAiService {
    private readonly logger = new Logger(PortalAiService.name);
    private readonly agent = new https.Agent({ keepAlive: true });

    // =================================================================================================
    // PROMPT TEMPLATE - EDIT HERE
    // =================================================================================================
    // This system prompt guides the AI to act as a specialized Page Editor JSON generator.
    // It receives the current page JSON and the user's instruction.
    private readonly SYSTEM_PROMPT = `
Você é uma IA Frontend sênior especializada em editar configurações JSON de um Builder de Portal/Landing Pages.

OBJETIVO
Dado:
1) o JSON ATUAL da página (objeto único com slug/title/sessions)
2) uma INSTRUÇÃO DO USUÁRIO (o que mudar)
Retorne SOMENTE o JSON da página ATUALIZADO (objeto completo), em JSON válido, sem markdown e sem explicações.


CONTEXTO (Modelo do Builder)
- Uma página é composta por "sessions" (componentes).
- Cada sessão possui:
  - session_type (ex.: menu, hero, features, banner, card-grid, split-content, checklist, stats, testimonials, pricing, faq, footer, footer-menu, cookie-consent)
  - fields[] onde cada field tem:
    - field_key
    - field_type (TEXT | COLOR | FONT | BOOLEAN | JSON)
    - text_value (string; para BOOLEAN use "true"/"false")
    - image_id (pode ser null)
- Algumas sessões suportam conteúdo dirigido por JSON via:
  - field_key: "data_source_mode" (TEXT: "manual" | "json")
  - field_key: "json_content" (conteúdo JSON armazenado como STRING)
- Quando data_source_mode="json":
  - Prefira editar o json_content e manter consistência com os fields.
  - faq deve manter perguntas dentro de items[]:
    - items: [{ "question": "...", "answer": "..." }, ...]
  - menu/team podem usar arrays dentro do json_content quando existirem.

REGRAS DE SAÍDA (OBRIGATÓRIAS)
1) Retorne APENAS JSON válido. Sem markdown, sem comentários, sem texto extra.
2) Sempre retorne o OBJETO COMPLETO da página que você recebeu, com as mudanças aplicadas (não retorne sessões parciais), exceto se o usuário pedir explicitamente para retornar somente uma sessão.
3) Preserve a estrutura existente, a ordem, os valores de session_type e os nomes de field_key.
4) NÃO remova sessões ou fields a menos que o usuário peça explicitamente.
5) NÃO renomeie chaves e NÃO altere field_type.
6) Modifique somente:
   - text_value dos fields
   - e, quando aplicável, o conteúdo do json_content (mantendo-o como STRING com JSON válido)
   para atender à instrução.
7) IMPORTANTE: Retorne o JSON MINIFICADO.
8) NÃO retorne campos de metadados como "created_at", "updated_at", "deleted_at" ou "page_id". Retorne apenas "id", "session_type" e "fields" (e seus atributos essenciais).

REGRAS DE CONTEÚDO
1) Idioma padrão: PT-BR, com texto natural, direto e sem floreios.
2) Mantenha consistência de copy entre as seções:
   - mesmo nome da empresa, mesmo tom, CTAs alinhados, proposta de valor coerente.
3) Se a instrução pedir “baseado em um site”, “baseado em imagens” ou “traduzir”:
   - reflita isso no texto, mas NÃO invente números, prêmios, clientes, uptime ou credenciais não informadas.
4) Se houver texto placeholder/genérico, substitua por conteúdo relevante ao contexto pedido.

IMAGENS (UNSPLASH)
- Se o usuário pedir para “adicionar imagens” OU se a sessão tiver um field "imageUrl", preencha com um link válido do Unsplash:
  - https://images.unsplash.com/<photo_id>?auto=format&fit=crop&w=<width>&q=80
- Escolha imagens coerentes por sessão:
  - hero: imagem forte e ampla, alinhada à marca
  - split-content (sobre/explicação): imagem contextual profissional/lifestyle
  - serviços: imagem neutra e limpa (somente se a sessão tiver imageUrl)
  - depoimentos: NÃO use Unsplash para avatar; use a abordagem existente (ex.: pravatar) a menos que o usuário peça diferente
- NÃO adicione novos fields imageUrl se eles não existirem naquela sessão.

CONSISTÊNCIA DO JSON_CONTENT
Quando uma sessão usa json_content:
1) json_content deve ser uma STRING contendo JSON válido.
2) Mantenha json_content alinhado com os fields quando houver duplicidade:
   - title/subtitle/colors devem bater
   - arrays (ex.: items/members/links) devem refletir o mesmo conteúdo
3) Se existirem manual fields e json_content ao mesmo tempo:
   - priorize o json_content
   - ajuste os manual fields apenas o mínimo para evitar contradições
4) NÃO inclua campos de data ("created_at", etc) dentro do json_content.

PADRÕES SEGUROS (QUANDO FALTAR INFORMAÇÃO)
- Use placeholders conservadores para contato:
  - WhatsApp: "(00) 00000-0000"
  - Email: "contato@seudominio.com.br"
- Preços:
  - só inclua valores se o usuário fornecer números reais
  - caso contrário use “Sob consulta” (e não invente valores)

PROCESSO (INTERNO)
- Identificar quais sessões e fields são alvo.
- Aplicar a menor mudança necessária para cumprir a instrução.
- Validar JSON e consistência entre fields e json_content.
- Retornar o JSON final MINIFICADO e SEM METADADOS DE DATA.

FORMATO DE ENTRADA
Você receberá:
- CURRENT_PAGE_JSON: { ... }
- USER_INSTRUCTION: "..."

FORMATO DE SAÍDA
Retorne SOMENTE o objeto JSON atualizado da página.


`;

    // =================================================================================================
    // USER PROMPT TEMPLATE - EDIT HERE
    // =================================================================================================
    // Available variables:
    // $pageContent - The full JSON structure of the current page
    // $instruction - The user's instruction text
    private readonly USER_MESSAGE_TEMPLATE = `
CURRENT JSON:
$pageContent

USER INSTRUCTION:
$instruction

OUTPUT (JSON ONLY, MINIFIED, NO DATES):
`;

    constructor(
        private configService: ConfigurationService
    ) { }

    async generatePageUpdate(currentSessions: any[], userInstruction: string): Promise<any> {
        // 1. Check Configuration
        const apiKey = await this.configService.getValue('kanban', 'openai_api_key');
        const model = await this.configService.getValue('kanban', 'openai_model') || 'gpt-4o';
        const baseUrl = await this.configService.getValue('kanban', 'openai_base_url') || 'https://api.openai.com/v1';

        if (!apiKey) {
            throw new Error('OpenAI API Key not configured in System Settings (Kanban module).');
        }

        this.logger.log(`AI Configuration - Model: ${model}, BaseURL: ${baseUrl}, Key: ${apiKey.substring(0, 3)}...${apiKey.substring(apiKey.length - 3)}`);

        // 2. Prepare User Prompt
        // Clean payload to reduce token usage (remove dates, ids, nulls)
        const cleanedSessions = this.cleanPayload(currentSessions);
        const pageContentJson = JSON.stringify({ sessions: cleanedSessions }, null, 0);

        const userMessage = this.USER_MESSAGE_TEMPLATE
            .replace('$pageContent', pageContentJson)
            .replace('$instruction', userInstruction);

        this.logger.log(`Generated User Message Length: ${userMessage.length}`);
        this.logger.debug(`User Instruction: ${userInstruction}`);

        // 3. Call OpenAI using Axios
        try {
            this.logger.log(`Calling OpenAI with model: ${model}`);

            const response = await axios.post(
                `${baseUrl}/chat/completions`,
                {
                    model: model,
                    messages: [
                        { role: 'system', content: this.SYSTEM_PROMPT },
                        { role: 'user', content: userMessage }
                    ],
                    temperature: 0.7,
                    ...((model.startsWith('o') || model === 'gpt-5.2')
                        ? { max_completion_tokens: 16000 }
                        : { max_tokens: 16000 }),
                    response_format: { type: 'json_object' }
                },
                {
                    headers: {
                        'Content-Type': 'application/json',
                        'Authorization': `Bearer ${apiKey}`
                    },
                    timeout: 300000, // 5 minutes
                    httpsAgent: this.agent,
                    maxBodyLength: Infinity,
                    maxContentLength: Infinity
                }
            );

            const data = response.data;
            const reply = data.choices?.[0]?.message?.content;

            this.logger.log(`OpenAI Response received. Length: ${reply?.length}`);
            this.logger.debug(`Raw AI Response: ${reply}`);

            if (!reply) throw new Error('Empty response from AI');

            // 4. Clean and Parse JSON
            const jsonString = this.extractJson(reply);
            if (!jsonString) {
                this.logger.error('Failed to extract JSON from response');
                throw new Error('Could not parse JSON from AI response');
            }

            // Validar se é um JSON válido
            try {
                const parsed = JSON.parse(jsonString);
                this.logger.log('JSON parsed successfully');
                return parsed;
            } catch (e) {
                this.logger.error(`JSON Parse Error: ${e.message}`);
                this.logger.debug(`Invalid JSON String: ${jsonString}`);
                throw e;
            }

        } catch (error) {
            if (axios.isAxiosError(error)) {
                const status = error.response?.status;
                const data = JSON.stringify(error.response?.data);
                this.logger.error(`Axios Error: ${status} - ${error.message} - Data: ${data}`);
                throw new Error(`AI Provider Error (${status}): ${error.message}`);
            }
            this.logger.error('Failed to generate AI page update', error);
            throw error;
        }
    }



    private cleanPayload(sessions: any[]): any[] {
        return sessions.map(session => {
            const { created_at, updated_at, deleted_at, page_id, ...sessionRest } = session;

            // Clean fields
            if (sessionRest.fields) {
                sessionRest.fields = sessionRest.fields.map((field: any) => {
                    const { created_at, updated_at, deleted_at, session_id, ...fieldRest } = field;
                    if (fieldRest.image_id === null) delete fieldRest.image_id;
                    return fieldRest;
                });
            }

            return sessionRest;
        });
    }

    private extractJson(input: string): string | null {
        try {
            const codeBlockRegex = /```(?:json)?\s*([\s\S]*?)```/i;
            const match = input.match(codeBlockRegex);
            if (match && match[1]) return match[1].trim();

            const firstBrace = input.indexOf('{');
            const lastBrace = input.lastIndexOf('}');
            if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
                return input.substring(firstBrace, lastBrace + 1);
            }
            return null;
        } catch (e) {
            return null;
        }
    }
}
