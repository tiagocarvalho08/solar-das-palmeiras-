# Módulo de Customização

## Objetivo
O módulo de **Customização** permite a personalização visual e funcional da plataforma (White-label), gerenciando configurações de tema, menus e identidade visual globalmente.

## Funcionalidades Principais
*   **Menu Dinâmico**: Editor visual para reordenar, adicionar ou ocultar itens do menu lateral.
*   **Identidade Visual**: Configuração de Cores (Primária, Secundária), Fontes e Logo.
*   **Configurações de Sistema**: Flags globais de comportamento (ex: Ambientes API de teste).

## Regras de Negócio
1.  **Singleton Settings**:
    *   O sistema opera com um único registro de configurações ativo. O serviço sempre recupera o primeiro registro encontrado.
2.  **Auto-Seeding**:
    *   Na inicialização, o módulo verifica e insere automaticamente itens de menu para novos módulos detectados, garantindo que o menu nunca fique incompleto após atualizações.
3.  **Auditoria de Mudança**:
    *   Alterações críticas (cores, menus) geram logs de auditoria detalhados (`Data Change`) para rastrear quem modificou a aparência do sistema.
