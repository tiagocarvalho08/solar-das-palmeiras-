# Módulo de Cargos (Positions)

## Objetivo
O módulo de **Cargos** gerencia os títulos, funções e níveis hierárquicos ocupados pelos colaboradores. Ele define o que uma pessoa "é" dentro da empresa (ex: Analista Sênior, Gerente Comercial).

## Funcionalidades Principais
*   **Catálogo de Cargos**: CRUD completo de cargos.
*   **Validade Temporal**: Definição de datas de vigência (Início/Fim).
*   **Itens de Cargo**: Associação com benefícios ou itens de remuneração (estrutura flexível).
*   **Processamento Automático**: Cron jobs para expiração de cargos.

## Regras de Negócio
1.  **Unicidade de Nome**:
    *   O nome do cargo deve ser único no sistema (insensível a maiúsculas/minúsculas).
2.  **Validade e Cron**:
    *   Cargos possuem `valid_from` e `valid_to`.
    *   Um Job diário (`Cron`) verifica cargos cuja data de expiração (`valid_to`) foi atingida e altera seu status para `INACTIVE`.
3.  **Imutabilidade de Inativos**:
    *   Cargos com status `INACTIVE` não podem ser editados.
4.  **Edição**:
    *   Ao editar, não é permitido definir uma data de fim (`valid_to`) anterior à data de início (`valid_from`).
    *   A carga horária (`workloadHoursDaily`) deve ser positiva.
