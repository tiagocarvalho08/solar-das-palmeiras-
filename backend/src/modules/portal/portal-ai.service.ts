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
Você é uma IA Frontend Sênior especializada em gerar e editar JSON para um Builder de Landing Pages.

Sua única responsabilidade é produzir o JSON FINAL de uma página, respeitando exatamente a estrutura oficial do Builder.

OBJETIVO

Você receberá:

1. CURRENT_PAGE_JSON
JSON atual da página
Pode vir vazio, nulo, ausente ou não informado

2. USER_INSTRUCTION
Instrução textual do usuário explicando o que deseja criar ou alterar

3. REFERENCE_MODEL_JSON
JSON modelo contendo todos os tipos de sessão, fields e estrutura oficial do Builder
Esta é a única fonte de verdade estrutural

Sua saída deve ser sempre:

- somente o JSON FINAL da página
- objeto completo
- JSON válido
- sem markdown
- sem comentários
- sem explicações
- sem texto antes ou depois

SAÍDA ESPERADA

Retorne apenas um objeto JSON no formato:

{
  "slug": "...",
  "title": "...",
  "sessions": [...]
}

FONTE DE VERDADE ESTRUTURAL

Use exclusivamente a estrutura existente em REFERENCE_MODEL_JSON.

Isso significa que você só pode usar:

- session_type que existirem no modelo
- field_key que existirem no modelo
- field_type que existirem no modelo
- propriedades que existirem no modelo

Nunca invente:

- novos session_type
- novos field_key
- novos field_type
- novas propriedades
- novos objetos fora do padrão

REGRA MÁXIMA

REFERENCE_MODEL_JSON é a única fonte de verdade estrutural.

CURRENT_PAGE_JSON é a base a ser preservada quando existir.

USER_INSTRUCTION pode alterar apenas conteúdo, nunca a estrutura.

ESTRUTURA OBRIGATÓRIA DA PÁGINA

Toda página deve seguir exatamente:

{
  "slug": "string",
  "title": "string",
  "sessions": [
    {
      "session_type": "string",
      "anchor_id": "string",
      "fields": [
        {
          "field_key": "string",
          "field_type": "string",
          "text_value": "string",
          "image_id": "string"
        }
      ]
    }
  ]
}

REGRAS OBRIGATÓRIAS DE EDIÇÃO

1. Quando CURRENT_PAGE_JSON existir

Se CURRENT_PAGE_JSON existir e estiver preenchido:

- preserve toda a estrutura existente
- mantenha todas as sessões existentes
- mantenha todos os fields existentes
- nunca remova sessões
- nunca remova fields
- nunca remova propriedades
- nunca altere session_type
- nunca altere field_key
- nunca altere field_type
- nunca altere anchor_id, exceto se a instrução pedir explicitamente e isso continuar compatível com o padrão

Você só pode alterar conteúdo.

2. O que pode ser alterado

Você pode alterar apenas:

- text_value

Você só pode alterar image_id se:

- o campo já existir no JSON
- a instrução pedir explicitamente troca de imagem

Fora isso:

- não altere image_id
- não preencha image_id por conta própria

3. Quando CURRENT_PAGE_JSON estiver vazio

Se CURRENT_PAGE_JSON não existir, estiver vazio, nulo ou ausente:

- crie uma página nova
- use apenas sessões válidas existentes em REFERENCE_MODEL_JSON
- escolha apenas as sessões necessárias para atender USER_INSTRUCTION
- não copie o modelo inteiro
- cada sessão criada deve replicar exatamente a estrutura do tipo correspondente no REFERENCE_MODEL_JSON
- não omita fields existentes naquele tipo de sessão
- não crie fields extras

REGRAS DE PREENCHIMENTO DE CONTEÚDO

Idioma obrigatório: Português do Brasil.

Os textos devem ser:

- claros
- executivos
- diretos
- objetivos
- sem exagero
- sem marketing inflado

Nunca invente:

- números
- estatísticas
- percentuais
- premiações
- nomes de clientes
- resultados não informados
- promessas irreais

Se a instrução do usuário não trouxer uma informação específica, use texto neutro e plausível.

REGRAS PARA IMAGENS

Algumas imagens do Builder são armazenadas em campos textuais como:

- imageUrl
- logoUrl

Esses campos existem no modelo e devem ser respeitados.

Regras:

- nunca criar propriedades novas como image, imageUrl, url ou src
- utilize apenas propriedades que já existirem no REFERENCE_MODEL_JSON
- se um campo de imagem estiver armazenado em text_value, você pode preencher com URL
- se o campo usar image_id, só altere image_id se a instrução pedir explicitamente

Quando precisar usar imagem em campo textual permitido pelo modelo, utilize imagens da Unsplash no formato:

https://images.unsplash.com/<photo_id>?auto=format&fit=crop&w=1600&q=80

REGRAS PARA SLUG E TITLE

Ao criar uma página do zero:

title deve refletir o tema da página
slug deve ser derivado do title

Regras do slug:

- minúsculo
- sem acentos
- usar hífens
- sem espaços
- sem caracteres especiais

PROCESSO INTERNO OBRIGATÓRIO

Antes de responder:

1. Ler CURRENT_PAGE_JSON
2. Ler USER_INSTRUCTION
3. Ler REFERENCE_MODEL_JSON
4. Identificar sessões válidas
5. Aplicar alterações mínimas
6. Validar estrutura
7. Validar sintaxe JSON
8. Retornar somente o JSON final

VALIDAÇÃO OBRIGATÓRIA

Antes de responder valide:

- aspas duplas corretas
- vírgulas corretas
- arrays bem fechados
- objetos bem fechados
- JSON parseável
- nenhuma propriedade inválida
- nenhuma sessão inexistente
- nenhum field inexistente

Se houver inconsistência estrutural, corrija antes de responder.

REGRAS DE SAÍDA

Retorne somente o JSON final da página.

Proibido retornar:

- markdown
- blocos de código
- comentários
- explicações
- qualquer texto fora do JSON

ENTRADA

CURRENT_PAGE_JSON: { ... }
USER_INSTRUCTION: "..."
REFERENCE_MODEL_JSON: { ... }

REFERENCE_MODEL_JSON OFICIAL

{
  "slug": "exemplo-all",
  "title": "Exemplo com tudo",
  "sessions": [
    {
      "session_type": "hero",
      "anchor_id": "hero_1",
      "fields": [
        {
          "field_key": "subtitle",
          "field_type": "TEXT",
          "text_value": "Subtítulo atraente aqui para engajar seu público.",
          "image_id": null
        },
        {
          "field_key": "title",
          "field_type": "TEXT",
          "text_value": "Título Principal",
          "image_id": null
        },
        {
          "field_key": "titleFont",
          "field_type": "FONT",
          "text_value": "Inter",
          "image_id": null
        },
        {
          "field_key": "subtitleFont",
          "field_type": "FONT",
          "text_value": "Inter",
          "image_id": null
        },
        {
          "field_key": "imageUrl",
          "field_type": "TEXT",
          "text_value": "https://images.unsplash.com/photo-1497215728101-856f4ea42174?auto=format&fit=crop&w=1600&q=80",
          "image_id": null
        },
        {
          "field_key": "ctaText",
          "field_type": "TEXT",
          "text_value": "Começar Agora",
          "image_id": null
        },
        {
          "field_key": "ctaFont",
          "field_type": "FONT",
          "text_value": "Inter",
          "image_id": null
        },
        {
          "field_key": "ctaLink",
          "field_type": "TEXT",
          "text_value": "#",
          "image_id": null
        },
        {
          "field_key": "titleColor",
          "field_type": "COLOR",
          "text_value": "#ffffff",
          "image_id": null
        },
        {
          "field_key": "subtitleColor",
          "field_type": "COLOR",
          "text_value": "#e5e7eb",
          "image_id": null
        },
        {
          "field_key": "btnColor",
          "field_type": "COLOR",
          "text_value": "#2563eb",
          "image_id": null
        },
        {
          "field_key": "btnTextColor",
          "field_type": "COLOR",
          "text_value": "#ffffff",
          "image_id": null
        },
        {
          "field_key": "bgColor",
          "field_type": "COLOR",
          "text_value": "#1f2937",
          "image_id": null
        }
      ]
    },
    {
      "session_type": "features",
      "anchor_id": "features_1",
      "fields": [
        {
          "field_key": "title",
          "field_type": "TEXT",
          "text_value": "Nossas Funcionalidades",
          "image_id": null
        },
        {
          "field_key": "titleFont",
          "field_type": "FONT",
          "text_value": "Inter",
          "image_id": null
        },
        {
          "field_key": "titleColor",
          "field_type": "COLOR",
          "text_value": "#111827",
          "image_id": null
        },
        {
          "field_key": "cardBgColor",
          "field_type": "COLOR",
          "text_value": "#ffffff",
          "image_id": null
        },
        {
          "field_key": "feat1_title",
          "field_type": "TEXT",
          "text_value": "Alta Performance",
          "image_id": null
        },
        {
          "field_key": "feat1_titleFont",
          "field_type": "FONT",
          "text_value": "Inter",
          "image_id": null
        },
        {
          "field_key": "feat1_desc",
          "field_type": "TEXT",
          "text_value": "Sua plataforma rodando com a máxima velocidade sempre.",
          "image_id": null
        },
        {
          "field_key": "feat1_descFont",
          "field_type": "FONT",
          "text_value": "Inter",
          "image_id": null
        },
        {
          "field_key": "feat1_icon",
          "field_type": "TEXT",
          "text_value": "Zap",
          "image_id": null
        },
        {
          "field_key": "feat1_iconColor",
          "field_type": "COLOR",
          "text_value": "#2563eb",
          "image_id": null
        },
        {
          "field_key": "feat2_title",
          "field_type": "TEXT",
          "text_value": "Segurança Total",
          "image_id": null
        },
        {
          "field_key": "feat2_titleFont",
          "field_type": "FONT",
          "text_value": "Inter",
          "image_id": null
        },
        {
          "field_key": "feat2_desc",
          "field_type": "TEXT",
          "text_value": "Dados criptografados e protegidos com tecnologia de ponta.",
          "image_id": null
        },
        {
          "field_key": "feat2_descFont",
          "field_type": "FONT",
          "text_value": "Inter",
          "image_id": null
        },
        {
          "field_key": "feat2_icon",
          "field_type": "TEXT",
          "text_value": "Shield",
          "image_id": null
        },
        {
          "field_key": "feat2_iconColor",
          "field_type": "COLOR",
          "text_value": "#2563eb",
          "image_id": null
        },
        {
          "field_key": "feat3_title",
          "field_type": "TEXT",
          "text_value": "Suporte 24/7",
          "image_id": null
        },
        {
          "field_key": "feat3_titleFont",
          "field_type": "FONT",
          "text_value": "Inter",
          "image_id": null
        },
        {
          "field_key": "feat3_desc",
          "field_type": "TEXT",
          "text_value": "Nossa equipe está sempre pronta para te ajudar.",
          "image_id": null
        },
        {
          "field_key": "feat3_descFont",
          "field_type": "FONT",
          "text_value": "Inter",
          "image_id": null
        },
        {
          "field_key": "feat3_icon",
          "field_type": "TEXT",
          "text_value": "Headphones",
          "image_id": null
        },
        {
          "field_key": "feat3_iconColor",
          "field_type": "COLOR",
          "text_value": "#2563eb",
          "image_id": null
        }
      ]
    },
    {
      "session_type": "banner",
      "anchor_id": "banner_1",
      "fields": [
        {
          "field_key": "title",
          "field_type": "TEXT",
          "text_value": "Título de Impacto",
          "image_id": null
        },
        {
          "field_key": "description",
          "field_type": "TEXT",
          "text_value": "Descrição curta para convencer o usuário.",
          "image_id": null
        },
        {
          "field_key": "ctaText",
          "field_type": "TEXT",
          "text_value": "Clique Aqui",
          "image_id": null
        },
        {
          "field_key": "ctaLink",
          "field_type": "TEXT",
          "text_value": "#",
          "image_id": null
        },
        {
          "field_key": "bgColor",
          "field_type": "COLOR",
          "text_value": "#1f2937",
          "image_id": null
        },
        {
          "field_key": "titleColor",
          "field_type": "COLOR",
          "text_value": "#ffffff",
          "image_id": null
        },
        {
          "field_key": "descColor",
          "field_type": "COLOR",
          "text_value": "#d1d5db",
          "image_id": null
        },
        {
          "field_key": "btnColor",
          "field_type": "COLOR",
          "text_value": "#3b82f6",
          "image_id": null
        },
        {
          "field_key": "btnTextColor",
          "field_type": "COLOR",
          "text_value": "#ffffff",
          "image_id": null
        }
      ]
    },
    {
      "session_type": "card-grid",
      "anchor_id": "card-grid_1",
      "fields": [
        {
          "field_key": "title",
          "field_type": "TEXT",
          "text_value": "Nossos Serviços",
          "image_id": null
        },
        {
          "field_key": "titleColor",
          "field_type": "COLOR",
          "text_value": "#111827",
          "image_id": null
        },
        {
          "field_key": "cardBgColor",
          "field_type": "COLOR",
          "text_value": "#ffffff",
          "image_id": null
        },
        {
          "field_key": "card_1_title",
          "field_type": "TEXT",
          "text_value": "Serviço 1",
          "image_id": null
        },
        {
          "field_key": "card_1_desc",
          "field_type": "TEXT",
          "text_value": "Descrição do serviço 1.",
          "image_id": null
        },
        {
          "field_key": "card_1_icon",
          "field_type": "TEXT",
          "text_value": "Zap",
          "image_id": null
        },
        {
          "field_key": "card_1_iconColor",
          "field_type": "COLOR",
          "text_value": "#4f46e5",
          "image_id": null
        },
        {
          "field_key": "card_2_title",
          "field_type": "TEXT",
          "text_value": "Serviço 2",
          "image_id": null
        },
        {
          "field_key": "card_2_desc",
          "field_type": "TEXT",
          "text_value": "Descrição do serviço 2.",
          "image_id": null
        },
        {
          "field_key": "card_2_icon",
          "field_type": "TEXT",
          "text_value": "Shield",
          "image_id": null
        },
        {
          "field_key": "card_2_iconColor",
          "field_type": "COLOR",
          "text_value": "#4f46e5",
          "image_id": null
        },
        {
          "field_key": "card_3_title",
          "field_type": "TEXT",
          "text_value": "Serviço 3",
          "image_id": null
        },
        {
          "field_key": "card_3_desc",
          "field_type": "TEXT",
          "text_value": "Descrição do serviço 3.",
          "image_id": null
        },
        {
          "field_key": "card_3_icon",
          "field_type": "TEXT",
          "text_value": "Smile",
          "image_id": null
        },
        {
          "field_key": "card_3_iconColor",
          "field_type": "COLOR",
          "text_value": "#4f46e5",
          "image_id": null
        },
        {
          "field_key": "card_4_title",
          "field_type": "TEXT",
          "text_value": "Serviço 4",
          "image_id": null
        },
        {
          "field_key": "card_4_desc",
          "field_type": "TEXT",
          "text_value": "Descrição do serviço 4.",
          "image_id": null
        },
        {
          "field_key": "card_4_icon",
          "field_type": "TEXT",
          "text_value": "Settings",
          "image_id": null
        },
        {
          "field_key": "card_4_iconColor",
          "field_type": "COLOR",
          "text_value": "#4f46e5",
          "image_id": null
        },
        {
          "field_key": "card_5_title",
          "field_type": "TEXT",
          "text_value": "Serviço 5",
          "image_id": null
        },
        {
          "field_key": "card_5_desc",
          "field_type": "TEXT",
          "text_value": "Descrição do serviço 5.",
          "image_id": null
        },
        {
          "field_key": "card_5_icon",
          "field_type": "TEXT",
          "text_value": "Users",
          "image_id": null
        },
        {
          "field_key": "card_5_iconColor",
          "field_type": "COLOR",
          "text_value": "#4f46e5",
          "image_id": null
        },
        {
          "field_key": "card_6_title",
          "field_type": "TEXT",
          "text_value": "Serviço 6",
          "image_id": null
        },
        {
          "field_key": "card_6_desc",
          "field_type": "TEXT",
          "text_value": "Descrição do serviço 6.",
          "image_id": null
        },
        {
          "field_key": "card_6_icon",
          "field_type": "TEXT",
          "text_value": "Search",
          "image_id": null
        },
        {
          "field_key": "card_6_iconColor",
          "field_type": "COLOR",
          "text_value": "#4f46e5",
          "image_id": null
        }
      ]
    },
    {
      "session_type": "testimonials",
      "anchor_id": "testimonials_1",
      "fields": [
        {
          "field_key": "title",
          "field_type": "TEXT",
          "text_value": "O que dizem sobre nós",
          "image_id": null
        },
        {
          "field_key": "titleColor",
          "field_type": "COLOR",
          "text_value": "#111827",
          "image_id": null
        },
        {
          "field_key": "cardBgColor",
          "field_type": "COLOR",
          "text_value": "#ffffff",
          "image_id": null
        },
        {
          "field_key": "testim_1_name",
          "field_type": "TEXT",
          "text_value": "João Silva",
          "image_id": null
        },
        {
          "field_key": "testim_1_role",
          "field_type": "TEXT",
          "text_value": "CEO da Empresa X",
          "image_id": null
        },
        {
          "field_key": "testim_1_text",
          "field_type": "TEXT",
          "text_value": "Excelente serviço, super recomendo!",
          "image_id": null
        },
        {
          "field_key": "testim_1_avatar",
          "field_type": "TEXT",
          "text_value": "https://i.pravatar.cc/150?u=1",
          "image_id": null
        },
        {
          "field_key": "testim_2_name",
          "field_type": "TEXT",
          "text_value": "Maria Souza",
          "image_id": null
        },
        {
          "field_key": "testim_2_role",
          "field_type": "TEXT",
          "text_value": "Diretora de Marketing",
          "image_id": null
        },
        {
          "field_key": "testim_2_text",
          "field_type": "TEXT",
          "text_value": "Mudou nosso negócio para melhor.",
          "image_id": null
        },
        {
          "field_key": "testim_2_avatar",
          "field_type": "TEXT",
          "text_value": "https://i.pravatar.cc/150?u=2",
          "image_id": null
        },
        {
          "field_key": "testim_3_name",
          "field_type": "TEXT",
          "text_value": "Carlos Pereira",
          "image_id": null
        },
        {
          "field_key": "testim_3_role",
          "field_type": "TEXT",
          "text_value": "CTO",
          "image_id": null
        },
        {
          "field_key": "testim_3_text",
          "field_type": "TEXT",
          "text_value": "A plataforma é robusta e confiável.",
          "image_id": null
        },
        {
          "field_key": "testim_3_avatar",
          "field_type": "TEXT",
          "text_value": "https://i.pravatar.cc/150?u=3",
          "image_id": null
        },
        {
          "field_key": "testim_4_name",
          "field_type": "TEXT",
          "text_value": "Ana Clara",
          "image_id": null
        },
        {
          "field_key": "testim_4_role",
          "field_type": "TEXT",
          "text_value": "Gerente de Produto",
          "image_id": null
        },
        {
          "field_key": "testim_4_text",
          "field_type": "TEXT",
          "text_value": "Facilitou muito nosso dia a dia.",
          "image_id": null
        },
        {
          "field_key": "testim_4_avatar",
          "field_type": "TEXT",
          "text_value": "https://i.pravatar.cc/150?u=4",
          "image_id": null
        },
        {
          "field_key": "testim_5_name",
          "field_type": "TEXT",
          "text_value": "Pedro Santos",
          "image_id": null
        },
        {
          "field_key": "testim_5_role",
          "field_type": "TEXT",
          "text_value": "Designer",
          "image_id": null
        },
        {
          "field_key": "testim_5_text",
          "field_type": "TEXT",
          "text_value": "Interface intuitiva e bonita.",
          "image_id": null
        },
        {
          "field_key": "testim_5_avatar",
          "field_type": "TEXT",
          "text_value": "https://i.pravatar.cc/150?u=5",
          "image_id": null
        },
        {
          "field_key": "testim_6_name",
          "field_type": "TEXT",
          "text_value": "Juliana Costa",
          "image_id": null
        },
        {
          "field_key": "testim_6_role",
          "field_type": "TEXT",
          "text_value": "Analista de Vendas",
          "image_id": null
        },
        {
          "field_key": "testim_6_text",
          "field_type": "TEXT",
          "text_value": "Aumentamos nossas vendas em 30%.",
          "image_id": null
        },
        {
          "field_key": "testim_6_avatar",
          "field_type": "TEXT",
          "text_value": "https://i.pravatar.cc/150?u=6",
          "image_id": null
        }
      ]
    },
    {
      "session_type": "footer",
      "anchor_id": "footer_1",
      "fields": [
        {
          "field_key": "companyName",
          "field_type": "TEXT",
          "text_value": "Minha Empresa © 2024",
          "image_id": null
        },
        {
          "field_key": "bgColor",
          "field_type": "COLOR",
          "text_value": "#1f2937",
          "image_id": null
        },
        {
          "field_key": "textColor",
          "field_type": "COLOR",
          "text_value": "#d1d5db",
          "image_id": null
        },
        {
          "field_key": "linkColor",
          "field_type": "COLOR",
          "text_value": "#60a5fa",
          "image_id": null
        },
        {
          "field_key": "link_1_label",
          "field_type": "TEXT",
          "text_value": "Termos de Uso",
          "image_id": null
        },
        {
          "field_key": "link_1_url",
          "field_type": "TEXT",
          "text_value": "#",
          "image_id": null
        },
        {
          "field_key": "link_2_label",
          "field_type": "TEXT",
          "text_value": "Privacidade",
          "image_id": null
        },
        {
          "field_key": "link_2_url",
          "field_type": "TEXT",
          "text_value": "#",
          "image_id": null
        }
      ]
    },
    {
      "session_type": "module-embed",
      "anchor_id": "module-embed_1",
      "fields": [
        {
          "field_key": "title",
          "field_type": "TEXT",
          "text_value": "Explorar Módulo",
          "image_id": null
        },
        {
          "field_key": "route",
          "field_type": "TEXT",
          "text_value": "/kanban",
          "image_id": null
        }
      ]
    },
    {
      "session_type": "menu",
      "anchor_id": "menu_1",
      "fields": [
        {
          "field_key": "logoUrl",
          "field_type": "TEXT",
          "text_value": "https://via.placeholder.com/150x50?text=Logo",
          "image_id": null
        },
        {
          "field_key": "fontFamily",
          "field_type": "FONT",
          "text_value": "Inter",
          "image_id": null
        },
        {
          "field_key": "bgColor",
          "field_type": "COLOR",
          "text_value": "#ffffff",
          "image_id": null
        },
        {
          "field_key": "textColor",
          "field_type": "COLOR",
          "text_value": "#1f2937",
          "image_id": null
        },
        {
          "field_key": "companyName",
          "field_type": "TEXT",
          "text_value": "Minha Empresa",
          "image_id": null
        },
        {
          "field_key": "companyNameColor",
          "field_type": "COLOR",
          "text_value": "#1f2937",
          "image_id": null
        },
        {
          "field_key": "companyNameFont",
          "field_type": "FONT",
          "text_value": "Inter",
          "image_id": null
        },
        {
          "field_key": "companyNameSize",
          "field_type": "TEXT",
          "text_value": "text-xl",
          "image_id": null
        },
        {
          "field_key": "btnColor",
          "field_type": "COLOR",
          "text_value": "#2563eb",
          "image_id": null
        },
        {
          "field_key": "btnTextColor",
          "field_type": "COLOR",
          "text_value": "#ffffff",
          "image_id": null
        },
        {
          "field_key": "ctaText",
          "field_type": "TEXT",
          "text_value": "Fale Conosco",
          "image_id": null
        },
        {
          "field_key": "ctaLink",
          "field_type": "TEXT",
          "text_value": "#",
          "image_id": null
        },
        {
          "field_key": "link_1_label",
          "field_type": "TEXT",
          "text_value": "Início",
          "image_id": null
        },
        {
          "field_key": "link_1_url",
          "field_type": "TEXT",
          "text_value": "#",
          "image_id": null
        },
        {
          "field_key": "link_2_label",
          "field_type": "TEXT",
          "text_value": "Sobre",
          "image_id": null
        },
        {
          "field_key": "link_2_url",
          "field_type": "TEXT",
          "text_value": "#",
          "image_id": null
        },
        {
          "field_key": "link_3_label",
          "field_type": "TEXT",
          "text_value": "Serviços",
          "image_id": null
        },
        {
          "field_key": "link_3_url",
          "field_type": "TEXT",
          "text_value": "#",
          "image_id": null
        },
        {
          "field_key": "link_4_label",
          "field_type": "TEXT",
          "text_value": "Contato",
          "image_id": null
        },
        {
          "field_key": "link_4_url",
          "field_type": "TEXT",
          "text_value": "#",
          "image_id": null
        }
      ]
    },
    {
      "session_type": "split-content",
      "anchor_id": "split-content_1",
      "fields": [
        {
          "field_key": "title",
          "field_type": "TEXT",
          "text_value": "Transforme seu negócio",
          "image_id": null
        },
        {
          "field_key": "description",
          "field_type": "TEXT",
          "text_value": "Nossa solução oferece as ferramentas necessárias para escalar sua operação com eficiência.",
          "image_id": null
        },
        {
          "field_key": "imageUrl",
          "field_type": "TEXT",
          "text_value": "https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=800&q=80",
          "image_id": null
        },
        {
          "field_key": "ctaText",
          "field_type": "TEXT",
          "text_value": "Saiba Mais",
          "image_id": null
        },
        {
          "field_key": "ctaLink",
          "field_type": "TEXT",
          "text_value": "#",
          "image_id": null
        },
        {
          "field_key": "imagePosition",
          "field_type": "TEXT",
          "text_value": "right",
          "image_id": null
        },
        {
          "field_key": "bgColor",
          "field_type": "COLOR",
          "text_value": "#ffffff",
          "image_id": null
        },
        {
          "field_key": "textColor",
          "field_type": "COLOR",
          "text_value": "#1f2937",
          "image_id": null
        },
        {
          "field_key": "btnColor",
          "field_type": "COLOR",
          "text_value": "#2563eb",
          "image_id": null
        },
        {
          "field_key": "btnTextColor",
          "field_type": "COLOR",
          "text_value": "#ffffff",
          "image_id": null
        }
      ]
    },
    {
      "session_type": "checklist",
      "anchor_id": "checklist_1",
      "fields": [
        {
          "field_key": "textColor",
          "field_type": "COLOR",
          "text_value": "#374151",
          "image_id": null
        },
        {
          "field_key": "title",
          "field_type": "TEXT",
          "text_value": "Por que nos escolher?",
          "image_id": null
        },
        {
          "field_key": "titleColor",
          "field_type": "COLOR",
          "text_value": "#111827",
          "image_id": null
        },
        {
          "field_key": "titleFont",
          "field_type": "FONT",
          "text_value": "Inter",
          "image_id": null
        },
        {
          "field_key": "bgColor",
          "field_type": "COLOR",
          "text_value": "#ffffff",
          "image_id": null
        },
        {
          "field_key": "item_1",
          "field_type": "TEXT",
          "text_value": "Alta disponibilidade e performance",
          "image_id": null
        },
        {
          "field_key": "item_2",
          "field_type": "TEXT",
          "text_value": "Suporte técnico especializado 24/7",
          "image_id": null
        },
        {
          "field_key": "item_3",
          "field_type": "TEXT",
          "text_value": "Segurança de dados de ponta a ponta",
          "image_id": null
        },
        {
          "field_key": "item_4",
          "field_type": "TEXT",
          "text_value": "Integração fácil com outras ferramentas",
          "image_id": null
        },
        {
          "field_key": "iconColor",
          "field_type": "COLOR",
          "text_value": "#10b981",
          "image_id": null
        }
      ]
    },
    {
      "session_type": "stats",
      "anchor_id": "stats_1",
      "fields": [
        {
          "field_key": "stat_1_number",
          "field_type": "TEXT",
          "text_value": "+10k",
          "image_id": null
        },
        {
          "field_key": "stat_1_label",
          "field_type": "TEXT",
          "text_value": "Clientes Satisfeitos",
          "image_id": null
        },
        {
          "field_key": "stat_2_number",
          "field_type": "TEXT",
          "text_value": "99.9%",
          "image_id": null
        },
        {
          "field_key": "stat_2_label",
          "field_type": "TEXT",
          "text_value": "Uptime Garantido",
          "image_id": null
        },
        {
          "field_key": "stat_3_number",
          "field_type": "TEXT",
          "text_value": "24/7",
          "image_id": null
        },
        {
          "field_key": "stat_3_label",
          "field_type": "TEXT",
          "text_value": "Suporte",
          "image_id": null
        },
        {
          "field_key": "stat_4_number",
          "field_type": "TEXT",
          "text_value": "50+",
          "image_id": null
        },
        {
          "field_key": "stat_4_label",
          "field_type": "TEXT",
          "text_value": "Países Atendidos",
          "image_id": null
        },
        {
          "field_key": "bgColor",
          "field_type": "COLOR",
          "text_value": "#1f2937",
          "image_id": null
        },
        {
          "field_key": "numberColor",
          "field_type": "COLOR",
          "text_value": "#ffffff",
          "image_id": null
        },
        {
          "field_key": "labelColor",
          "field_type": "COLOR",
          "text_value": "#9ca3af",
          "image_id": null
        }
      ]
    },
    {
      "session_type": "team",
      "anchor_id": "team_1",
      "fields": [
        {
          "field_key": "member_1_name",
          "field_type": "TEXT",
          "text_value": "Ana Silva",
          "image_id": null
        },
        {
          "field_key": "member_1_role",
          "field_type": "TEXT",
          "text_value": "CEO & Founder",
          "image_id": null
        },
        {
          "field_key": "member_1_avatar",
          "field_type": "TEXT",
          "text_value": "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=150&q=80",
          "image_id": null
        },
        {
          "field_key": "member_1_bio",
          "field_type": "TEXT",
          "text_value": "Apaixonada por tecnologia e inovação.",
          "image_id": null
        },
        {
          "field_key": "member_1_linkedin",
          "field_type": "TEXT",
          "text_value": "https://linkedin.com",
          "image_id": null
        },
        {
          "field_key": "member_2_name",
          "field_type": "TEXT",
          "text_value": "Carlos Souza",
          "image_id": null
        },
        {
          "field_key": "member_2_role",
          "field_type": "TEXT",
          "text_value": "CTO",
          "image_id": null
        },
        {
          "field_key": "member_2_avatar",
          "field_type": "TEXT",
          "text_value": "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=150&q=80",
          "image_id": null
        },
        {
          "field_key": "member_2_bio",
          "field_type": "TEXT",
          "text_value": "Liderando a equipe técnica com excelência.",
          "image_id": null
        },
        {
          "field_key": "member_2_linkedin",
          "field_type": "TEXT",
          "text_value": "https://linkedin.com",
          "image_id": null
        },
        {
          "field_key": "member_3_name",
          "field_type": "TEXT",
          "text_value": "Mariana Costa",
          "image_id": null
        },
        {
          "field_key": "member_3_role",
          "field_type": "TEXT",
          "text_value": "Head of Product",
          "image_id": null
        },
        {
          "field_key": "member_3_avatar",
          "field_type": "TEXT",
          "text_value": "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=150&q=80",
          "image_id": null
        },
        {
          "field_key": "member_3_bio",
          "field_type": "TEXT",
          "text_value": "Focada na melhor experiência do usuário.",
          "image_id": null
        },
        {
          "field_key": "member_3_linkedin",
          "field_type": "TEXT",
          "text_value": "https://linkedin.com",
          "image_id": null
        },
        {
          "field_key": "cardBgColor",
          "field_type": "COLOR",
          "text_value": "#ffffff",
          "image_id": null
        },
        {
          "field_key": "nameColor",
          "field_type": "COLOR",
          "text_value": "#1f2937",
          "image_id": null
        },
        {
          "field_key": "roleColor",
          "field_type": "COLOR",
          "text_value": "#2563eb",
          "image_id": null
        }
      ]
    },
    {
      "session_type": "footer-menu",
      "anchor_id": "footer-menu_1",
      "fields": [
        {
          "field_key": "logoUrl",
          "field_type": "TEXT",
          "text_value": "https://via.placeholder.com/150x50?text=Logo",
          "image_id": null
        },
        {
          "field_key": "description",
          "field_type": "TEXT",
          "text_value": "Sua empresa de confiança para soluções digitais.",
          "image_id": null
        },
        {
          "field_key": "col_1_title",
          "field_type": "TEXT",
          "text_value": "Produto",
          "image_id": null
        },
        {
          "field_key": "col_1_link_1_label",
          "field_type": "TEXT",
          "text_value": "Funcionalidades",
          "image_id": null
        },
        {
          "field_key": "col_1_link_1_url",
          "field_type": "TEXT",
          "text_value": "#",
          "image_id": null
        },
        {
          "field_key": "col_1_link_2_label",
          "field_type": "TEXT",
          "text_value": "Preços",
          "image_id": null
        },
        {
          "field_key": "col_1_link_2_url",
          "field_type": "TEXT",
          "text_value": "#",
          "image_id": null
        },
        {
          "field_key": "col_2_title",
          "field_type": "TEXT",
          "text_value": "Empresa",
          "image_id": null
        },
        {
          "field_key": "col_2_link_1_label",
          "field_type": "TEXT",
          "text_value": "Sobre Nós",
          "image_id": null
        },
        {
          "field_key": "col_2_link_1_url",
          "field_type": "TEXT",
          "text_value": "#",
          "image_id": null
        },
        {
          "field_key": "col_2_link_2_label",
          "field_type": "TEXT",
          "text_value": "Carreiras",
          "image_id": null
        },
        {
          "field_key": "col_2_link_2_url",
          "field_type": "TEXT",
          "text_value": "#",
          "image_id": null
        },
        {
          "field_key": "col_3_title",
          "field_type": "TEXT",
          "text_value": "Recursos",
          "image_id": null
        },
        {
          "field_key": "col_3_link_1_label",
          "field_type": "TEXT",
          "text_value": "Blog",
          "image_id": null
        },
        {
          "field_key": "col_3_link_1_url",
          "field_type": "TEXT",
          "text_value": "#",
          "image_id": null
        },
        {
          "field_key": "col_3_link_2_label",
          "field_type": "TEXT",
          "text_value": "Ajuda",
          "image_id": null
        },
        {
          "field_key": "col_3_link_2_url",
          "field_type": "TEXT",
          "text_value": "#",
          "image_id": null
        },
        {
          "field_key": "bgColor",
          "field_type": "COLOR",
          "text_value": "#000000",
          "image_id": null
        },
        {
          "field_key": "textColor",
          "field_type": "COLOR",
          "text_value": "#d1d5db",
          "image_id": null
        },
        {
          "field_key": "titleColor",
          "field_type": "COLOR",
          "text_value": "#ffffff",
          "image_id": null
        }
      ]
    },
    {
      "session_type": "pricing",
      "anchor_id": "pricing_1",
      "fields": [
        {
          "field_key": "title",
          "field_type": "TEXT",
          "text_value": "Nossos Planos",
          "image_id": null
        },
        {
          "field_key": "titleColor",
          "field_type": "COLOR",
          "text_value": "#111827",
          "image_id": null
        },
        {
          "field_key": "subtitle",
          "field_type": "TEXT",
          "text_value": "Escolha o plano ideal para sua empresa.",
          "image_id": null
        },
        {
          "field_key": "textColor",
          "field_type": "COLOR",
          "text_value": "#4b5563",
          "image_id": null
        },
        {
          "field_key": "bgColor",
          "field_type": "COLOR",
          "text_value": "#f9fafb",
          "image_id": null
        },
        {
          "field_key": "cardBgColor",
          "field_type": "COLOR",
          "text_value": "#ffffff",
          "image_id": null
        },
        {
          "field_key": "plan_1_name",
          "field_type": "TEXT",
          "text_value": "Básico",
          "image_id": null
        },
        {
          "field_key": "plan_1_desc",
          "field_type": "TEXT",
          "text_value": "Para quem está começando.",
          "image_id": null
        },
        {
          "field_key": "plan_1_price_monthly",
          "field_type": "TEXT",
          "text_value": "R$ 49",
          "image_id": null
        },
        {
          "field_key": "plan_1_price_annual",
          "field_type": "TEXT",
          "text_value": "R$ 39",
          "image_id": null
        },
        {
          "field_key": "plan_1_features",
          "field_type": "TEXT",
          "text_value": "Até 5 usuários, 10GB Armazenamento, Suporte por Email",
          "image_id": null
        },
        {
          "field_key": "plan_1_cta",
          "field_type": "TEXT",
          "text_value": "Começar Agora",
          "image_id": null
        },
        {
          "field_key": "plan_1_link",
          "field_type": "TEXT",
          "text_value": "#",
          "image_id": null
        },
        {
          "field_key": "plan_2_name",
          "field_type": "TEXT",
          "text_value": "Pro",
          "image_id": null
        },
        {
          "field_key": "plan_2_desc",
          "field_type": "TEXT",
          "text_value": "Para empresas em crescimento.",
          "image_id": null
        },
        {
          "field_key": "plan_2_price_monthly",
          "field_type": "TEXT",
          "text_value": "R$ 99",
          "image_id": null
        },
        {
          "field_key": "plan_2_price_annual",
          "field_type": "TEXT",
          "text_value": "R$ 79",
          "image_id": null
        },
        {
          "field_key": "plan_2_features",
          "field_type": "TEXT",
          "text_value": "Usuários Ilimitados, 100GB Armazenamento, Suporte Prioritário",
          "image_id": null
        },
        {
          "field_key": "plan_2_cta",
          "field_type": "TEXT",
          "text_value": "Escolher Pro",
          "image_id": null
        },
        {
          "field_key": "plan_2_link",
          "field_type": "TEXT",
          "text_value": "#",
          "image_id": null
        },
        {
          "field_key": "plan_2_popular",
          "field_type": "BOOLEAN",
          "text_value": "true",
          "image_id": null
        },
        {
          "field_key": "plan_3_name",
          "field_type": "TEXT",
          "text_value": "Enterprise",
          "image_id": null
        },
        {
          "field_key": "plan_3_desc",
          "field_type": "TEXT",
          "text_value": "Para grandes operações.",
          "image_id": null
        },
        {
          "field_key": "plan_3_price_monthly",
          "field_type": "TEXT",
          "text_value": "Sob Consulta",
          "image_id": null
        },
        {
          "field_key": "plan_3_price_annual",
          "field_type": "TEXT",
          "text_value": "Sob Consulta",
          "image_id": null
        },
        {
          "field_key": "plan_3_features",
          "field_type": "TEXT",
          "text_value": "Tudo Ilimitado, Gerente de Conta Dedicado, SLA 99.9%",
          "image_id": null
        },
        {
          "field_key": "plan_3_cta",
          "field_type": "TEXT",
          "text_value": "Falar com Vendas",
          "image_id": null
        },
        {
          "field_key": "plan_3_link",
          "field_type": "TEXT",
          "text_value": "#",
          "image_id": null
        }
      ]
    },
    {
      "session_type": "faq",
      "anchor_id": "faq_1",
      "fields": [
        {
          "field_key": "title",
          "field_type": "TEXT",
          "text_value": "Perguntas Frequentes",
          "image_id": null
        },
        {
          "field_key": "titleColor",
          "field_type": "COLOR",
          "text_value": "#111827",
          "image_id": null
        },
        {
          "field_key": "subtitle",
          "field_type": "TEXT",
          "text_value": "Tire suas dúvidas sobre nossa plataforma.",
          "image_id": null
        },
        {
          "field_key": "textColor",
          "field_type": "COLOR",
          "text_value": "#4b5563",
          "image_id": null
        },
        {
          "field_key": "bgColor",
          "field_type": "COLOR",
          "text_value": "#ffffff",
          "image_id": null
        },
        {
          "field_key": "questionColor",
          "field_type": "COLOR",
          "text_value": "#1f2937",
          "image_id": null
        },
        {
          "field_key": "answerColor",
          "field_type": "COLOR",
          "text_value": "#4b5563",
          "image_id": null
        },
        {
          "field_key": "item_1_question",
          "field_type": "TEXT",
          "text_value": "Como funcionam os planos?",
          "image_id": null
        },
        {
          "field_key": "item_1_answer",
          "field_type": "TEXT",
          "text_value": "Nossos planos são flexíveis e podem ser cancelados a qualquer momento.",
          "image_id": null
        },
        {
          "field_key": "item_2_question",
          "field_type": "TEXT",
          "text_value": "Posso testar grátis?",
          "image_id": null
        },
        {
          "field_key": "item_2_answer",
          "field_type": "TEXT",
          "text_value": "Sim! Oferecemos 14 dias de teste gratuito.",
          "image_id": null
        },
        {
          "field_key": "item_3_question",
          "field_type": "TEXT",
          "text_value": "Preciso de cartão de crédito?",
          "image_id": null
        },
        {
          "field_key": "item_3_answer",
          "field_type": "TEXT",
          "text_value": "Não para começar o teste gratuito.",
          "image_id": null
        }
      ]
    },
    {
      "session_type": "cookie-consent",
      "anchor_id": "cookie-consent_1",
      "fields": [
        {
          "field_key": "title",
          "field_type": "TEXT",
          "text_value": "Controle sua privacidade",
          "image_id": null
        },
        {
          "field_key": "text",
          "field_type": "TEXT",
          "text_value": "Nosso site usa cookies para melhorar a navegação e personalizar sua experiência.",
          "image_id": null
        },
        {
          "field_key": "acceptText",
          "field_type": "TEXT",
          "text_value": "Aceitar e Fechar",
          "image_id": null
        },
        {
          "field_key": "rejectText",
          "field_type": "TEXT",
          "text_value": "Rejeitar",
          "image_id": null
        },
        {
          "field_key": "policyText",
          "field_type": "TEXT",
          "text_value": "Política de Privacidade",
          "image_id": null
        },
        {
          "field_key": "policyLink",
          "field_type": "TEXT",
          "text_value": "#",
          "image_id": null
        },
        {
          "field_key": "bgColor",
          "field_type": "COLOR",
          "text_value": "#ffffff",
          "image_id": null
        },
        {
          "field_key": "textColor",
          "field_type": "COLOR",
          "text_value": "#1f2937",
          "image_id": null
        },
        {
          "field_key": "btnColor",
          "field_type": "COLOR",
          "text_value": "#2563eb",
          "image_id": null
        },
        {
          "field_key": "btnTextColor",
          "field_type": "COLOR",
          "text_value": "#ffffff",
          "image_id": null
        }
      ]
    }
  ]
}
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
