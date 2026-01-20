# Módulo de Auditoria

## Objetivo
O módulo de **Auditoria** é o mecanismo central de rastreabilidade do sistema. Ele registra eventos críticos, operações sensíveis e alterações de dados, garantindo conformidade e segurança. Seu design foca na imutabilidade e detalhamento granular das ações.

## Funcionalidades Principais
*   **Log de Eventos**: Registro de ações como Login, Logout, Erros, Tentativas de Acesso.
*   **Log de Dados (Data Change)**: Rastreamento detalhado de alterações em registros (INSERT, UPDATE, DELETE), capturando valores "Antes" e "Depois" (Old/New Value).
*   **Visualização**: Interface para consulta de logs com filtros avançados (por módulo, usuário, operação).

## Regras de Negócio
1.  **Imutabilidade**: Registros de auditoria são criados para serem definitivos; o sistema não expõe rotas para editar ou excluir logs (exceto via acesso direto ao banco por admin DB).
2.  **Rastreamento Completo**:
    *   Todo evento deve conter: Usuário (Autor), Módulo de Origem, Tipo de Operação e Detalhes (JSON).
    *   Para alterações de dados (`Data Change`), o sistema salva o campo específico que mudou.
3.  **Performance**:
    *   Logs são indexados por data e operação.
    *   A listagem padrão ordena do mais recente para o mais antigo.
4.  **Segurança**:
    *   As senhas e dados sensíveis (como segredos MFA) **nunca** devem ser logados em texto plano.

## Como Utilizar (Desenvolvedores)

A auditoria é geralmente automática para entidades TypeORM via subscribers, mas pode ser invocada manualmente para eventos de negócio.

### Injetar o Serviço
```typescript
import { AuditService } from '../audit/audit.service';
```

### Logar um Evento Genérico
Use para ações que não envolvem mudança de dados, como Login, Download de Relatório, etc.

```typescript
await this.auditService.logEvent({
    module: 'relatorios',
    action: 'DOWNLOAD_PDF',
    description: 'Usuário baixou o relatório anual de vendas',
    user: currentUser, // Objeto user ou { id: '...' }
    metadata: { reportId: 123, period: '2025' } // JSON livre
});
```

### Logar Mudança de Dados (Manual)
Caso não use a automação do TypeORM, registre a mudança explicitamente:

```typescript
await this.auditService.logDataChange(
    'users', // Nome da tabela/entidade
    userId,  // ID do registro afetado
    'UPDATE',
    oldUserData, // Objeto completo ANTES
    newUserData, // Objeto completo DEPOIS
    currentUser
);
// O serviço calcula automaticamente o diff e salva apenas os campos alterados.
```
