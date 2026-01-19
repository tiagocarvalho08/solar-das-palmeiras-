# Módulo de Customização

O módulo de **Customização** permite adaptar a aparência e identidade visual da plataforma para atender aos requisitos corporativos da empresa.

## Funcionalidades Principais

*   **Temas**: Editor visual para cores primárias, secundárias e texto.
*   **Identidade**: Configuração de Título da Aplicação.
*   **Menu**: Gestão (futura) da ordem dos itens de menu.

## Integrações

*   **Frontend**: A `ThemeProvider` consome essas configurações no load da aplicação para injetar variáveis CSS CSS (`:root`).

## Detalhes Técnicos

*   **Entidade**: `Settings`, `MenuItem`
*   **Tabela**: `settings`, `menu_items`
*   **Dependências**: Nenhuma.
