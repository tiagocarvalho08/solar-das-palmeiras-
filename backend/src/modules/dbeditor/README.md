# Módulo DB Editor

## Objetivo
O módulo **DB Editor** é uma ferramenta administrativa avançada para manutenção direta dos dados. Ele permite visualizar esquemas, consultar registros brutos e realizar correções pontuais (UPDATE) diretamente nas tabelas, com auditoria rigorosa.

## Funcionalidades Principais
*   **Explorador de Esquema**: Listagem de tabelas, contagem de linhas e tamanho em disco (via `information_schema`).
*   **Visualizador de Dados**: Grid genérico para ver dados de qualquer tabela do sistema.
*   **Edição In-Place**: Capacidade de editar células específicas de registros.

## Regras de Negócio
1.  **Segurança e Validação**:
    *   Nomes de tabelas são validados via Regex (alfanumérico) para prevenir SQL Injection.
    *   A primary key é detectada automaticamente via metadados do Postgres para garantir updates seguros sob o registro correto.
2.  **Auditoria Obrigatória**:
    *   Toda operação de escrita (UPDATE) gera automaticamente um log de Auditoria do tipo `DATA_CHANGE`, registrando o valor antigo e o novo valor de cada campo modificado.
3.  **Escopo**:
    *   A ferramenta limita-se ao esquema `public` do banco de dados conectado via TypeORM.
