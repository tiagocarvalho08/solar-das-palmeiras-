# Módulo AI Assessment (Arquitetura e Governança)

Este módulo é responsável por conduzir entrevistas de diagnóstico de maturidade em IA, extrair insights estruturados e gerar visões estratégicas para tomadores de decisão.

---

## 🏗️ Estrutura Arquitetural

### 1. Governança de Prompts (Regra Crítica)
Seguindo o padrão de isolamento de artefatos de IA, todos os prompts e manuais consultivos devem residir obrigatoriamente no diretório:
`backend/src/modules/ai-assessment/prompts/`

**Arquivos Atuais:**
*   `prompt.md`: Orquestração da conversa em tempo real (Chatbot).
*   `extraction-prompt.md`: Motor de extração semântica para conversão de transcrição em dados JSON.
*   `organization_knowledge_base.md`: Base de conhecimento completa da empresa para contextualização profunda do entrevistador.
*   `strategic-prompt.md`: Consultor estratégico para análise de dashboard.
*   `kpi-manual.md`: Racional detalhado dos 5 Pilares de Evidência para cada dimensão de maturidade.

> **Nota:** O código nos serviços `AiAssessmentService` e `AiAssessmentAnalyticsService` está configurado para buscar esses arquivos primeiro no banco de dados (via Configuration) e, como fallback, no diretório acima.

### 2. Entidades e Persistência
O diagnóstico é persistido em uma estrutura altamente normalizada para permitir auditoria granulada:
*   `Interviews`: Cabeçalho da avaliação.
*   `Maturity`: Scores quantitativos ponderados (Escala 0-100%).
*   `Opportunities`: Projetos sugeridos com ROI e impacto.
*   `Pains` & `Frictions`: Mapeamento de gargalos e barreiras culturais.
*   `Insights`: Fragmentos da conversa que justificam as notas.

### 3. Integração com Auditoria
Toda extração gera logs que permitem ao usuário clicar em um KPI e visualizar o "porquê" (Pilar de Evidência) daquela nota, garantindo transparência no modelo black-box da IA.

### 4. Otimização e Performance (OpenAI Prompt Caching)
Como o módulo utiliza prompts extensos e manuais de referência (KPIs e Frameworks) que são enviados em todas as requisições estratégicas, o sistema é desenhado para maximizar o **Prompt Caching** da OpenAI:
*   **Prefixos Estáticos**: Mantemos a base de conhecimento (`organization_knowledge_base.md`) e os manuais (`{{kpiManual}}`, `{{frameworksManual}}`) obrigatoriamente no **início** do system prompt.
*   **Por que no início?**: O sistema de cache da OpenAI (`Prompt Caching`) funciona exclusivamente de forma sequencial a partir do primeiro token. Se houver qualquer variação no início da mensagem (como dados dinâmicos do dashboard), o cache é totalmente invalidado para todo o conteúdo que viria depois. Mantendo os manuais extensos como prefixo fixo, garantimos o reaproveitamento máximo.
*   **Benefício**: Redução de custos em até 50% (tokens de cache são mais baratos) e resposta até 80% mais rápida (cache hits não exigem re-processamento).

### 5. Personalização e Contexto
O sistema agora injeta dinamicamente os dados do entrevistado (`{{name}}`, `{{role}}`, `{{department}}`) no prompt, instruindo a IA a realizar uma abordagem personalizada e evitar perguntas redundantes sobre a identidade do usuário.

### 6. Preferências Globais do Painel (v2.2.0)
Para controle refinado de dados por cliente, o sistema integra-se ao `ConfigurationService` global.
* **Chave de Configuração:** `show_maturity_in_ia` (Booleano)
* **Escopo:** `GLOBAL` (userId = null no banco de dados)
* **Efeito:** Controla a visibilidade do módulo de maturidade no dashboard executivo e redimensiona dinamicamente a Matriz de Priorização no React.

---

## 🛠️ Manutenção e Evolução
*   **Alteração de Pesos:** Deve ser feita no `AiAssessmentAnalyticsService.ts` e refletida no `kpi-manual.md`.
*   **Novas Dimensões:** Devem ser adicionadas ao DTO, à entidade de Maturity e ao prompt de extração simultaneamente.
*   **Alterações de Configuração:** Novas preferências do dashboard executivo devem ser registradas no construtor de `AiAssessmentModule` e mapeadas nos endpoints correspondentes do controller.
