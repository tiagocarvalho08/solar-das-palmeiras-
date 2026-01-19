# Módulo de Configuração

## Objetivo
O módulo de **Configuração** fornece uma infraestrutura flexível para gerenciar parâmetros do sistema em tempo de execução, permitindo que administradores ajustem comportamentos (ex: regras de senha, provedor de email) sem necessidade de re-deploy ou alteração de código.

## Funcionalidades Principais
*   **Definição Dinâmica**: Módulos registram seus próprios schemas de configuração na inicialização (`onModuleInit`).
*   **Escopos**: Suporte a configurações Globais (Sistema) e por Usuário (Preferências).
*   **Tipagem Forte**: Suporte a tipos como Texto, Número, Booleano, Senha, Seleção, etc.
*   **Dependência Condicional**: Campos que aparecem/desaparecem baseados no valor de outros campos (ex: mostrar host SMTP apenas se provider for SMTP).

## Regras de Negócio
1.  **Registro vs Valor**:
    *   *Definição*: O "Schema" de uma configuração (Label, Tipo, Default) é código.
    *   *Valor*: O valor efetivo é salvo no banco.
    *   Se nenhum valor for salvo, o sistema usa o `defaultValue`.
2.  **Herança e Escopo**:
    *   **GLOBAL**: Afeta todo o sistema. Apenas admins podem alterar.
    *   **USER**: Afeta apenas o usuário logado.
    *   O serviço resolve o valor nesta ordem: Valor Específico (User) -> Valor Global (se aplicável) -> Default.
3.  **Segurança**:
    *   Valores do tipo `password` podem ter tratamento especial de interface (mascarados), embora armazenados de forma reversível se necessário para uso pelo backend (ex: senha SMTP).
4.  **Imutabilidade de Chaves**:
    *   As chaves (`keys`) de configuração (ex: `smtp_host`) são identificadores fixos definidos no código. Alterá-las no código reseta o valor para o default se não houver migração de dados.
