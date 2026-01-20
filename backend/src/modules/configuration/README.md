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

## Como Utilizar (Desenvolvedores)

### Definir Configuração de um Módulo
No `onModuleInit` do seu serviço ou módulo:

```typescript
// Se registrando via ConfigurationService (exemplo conceitual)
this.configurationService.registerSchema({
    module: 'financeiro',
    settings: [
        {
            key: 'max_invoice_amount',
            label: 'Valor Máximo de Nota Fiscal',
            type: 'number',
            defaultValue: 50000,
            description: 'Teto para emissão automática'
        }
    ]
});
```

### Ler uma Configuração
Para acessar um valor, injete o `ConfigurationService` e chame `get`.

```typescript
const maxAmount = await this.configurationService.get('max_invoice_amount');
// O serviço resolve automaticamente se há um override para o usuário atual ou retorna o global/default.
```

### Ler Configuração com Contexto de Usuário
Se estiver em um contexto (background job) onde o usuário não é implícito, passe o ID:

```typescript
const userSettings = await this.configurationService.get('theme_dark_mode', userId);
```
