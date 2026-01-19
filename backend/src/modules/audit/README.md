# Módulo de Auditoria

O módulo de **Auditoria** centraliza o registro de atividades críticas do sistema, garantindo rastreabilidade e conformidade com normas de segurança.

## Funcionalidades Principais

*   **Log Automático**: Intercepta operações de escrita (Create, Update, Delete) via Subscribers do TypeORM.
*   **Rastreabilidade**: Armazena quem fez, o quê, quando e o IP de origem.
*   **Comparação de Mudanças**: Registra o estado anterior e o novo estado dos dados (diff).
*   **Visualização Detalhada**: Interface para consulta de logs com filtros avançados por módulo, usuário e data.

## Integrações

*   **Global**: Todos os módulos persistentes do sistema são automaticamente auditados se utilizarem o repositório padrão.

## Detalhes Técnicos

*   **Entidade**: `AuditLog`
*   **Tabela**: `audit_logs`
*   **Dependências**: Nenhuma (Módulo Core).
