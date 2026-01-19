# Módulo de Configuração

O módulo de **Configuração** fornece uma infraestrutura unificada para gestão de parâmetros do sistema, permitindo que cada módulo registre suas próprias chaves de configuração sem necessidade de alterar o schema do banco.

## Funcionalidades Principais

*   **Registro Dinâmico**: Módulos registram suas configurações no startup (`onModuleInit`).
*   **Tipagem Forte**: Suporte a tipos `STRING`, `NUMBER`, `BOOLEAN`, `MONEY`.
*   **UI Automática**: Geração automática de formulários de configuração no frontend.
*   **Persistência**: Armazenamento centralizado na tabela `configurations`.

## Integrações

*   **Usage**: Injetar `ConfigurationService` em qualquer módulo para ler ou registrar configs.
*   **Emails**: Armazena configurações de SMTP/Sendgrid.

## Detalhes Técnicos

*   **Entidade**: `ConfigurationValue`
*   **Tabela**: `configuration_values`
*   **Dependências**: Nenhuma (Módulo Core).
