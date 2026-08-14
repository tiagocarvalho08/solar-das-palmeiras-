# Módulo de Notificações Internas

## Objetivo
O módulo de **Notificações** gerencia o fluxo de alertas e mensagens **internas** para os usuários (In-App). Ele serve como a "Central de Notificações" (sininho) da plataforma, permitindo comunicação direta, avisos de sistema e broadcasts para grupos.

## Funcionalidades Principais
*   **Envio Direcionado**: Envio para Usuário único, Unidade Organizacional (com ou sem recursão) ou Lista via CSV.
*   **Central de Mensagens**: Listagem, contagem de não-lidas e marcação de "Lida".
*   **Importação CSV**: Processamento de arquivos para envio em massa (Batch).

## Regras de Negócio
1.  **Targeting (Alvos)**:
    *   **Unidade Organizacional**: Ao enviar para uma OU, o sistema pode (opcionalmente) incluir todos os descendentes (árvore completa).
    *   **CSV**: O sistema tenta identificar a coluna de emails automaticamente (header 'email' ou coluna 0). Falha apenas para linhas inválidas, reportando sucesso parcial.
2.  **Persistência**:
    *   As notificações são persistidas no banco de dados para consulta histórica.
    *   O status de leitura (`read`) é individual por usuário.
3.  **Segurança**:
    *   Usuários só podem ver suas próprias notificações.
4.  **Integração**:
    *   Focada na experiência **dentro da plataforma**. (Emails são tratados pelo módulo `Email`).

## Como Utilizar (Desenvolvedores)

### Injetar o Serviço
Para enviar notificações de qualquer outro módulo, injete o `NotificationsService`:

```typescript
import { NotificationsService } from '../notifications/notifications.service';

constructor(
    private readonly notificationsService: NotificationsService
) {}
```

### Enviar Notificação Simples
Ideal para avisos diretos a um usuário específico.

```typescript
await this.notificationsService.create({
    userId: 'uuid-do-usuario-destino',
    title: 'Tarefa Concluída',
    message: 'A importação do arquivo foi finalizada com sucesso.',
    type: 'info', // 'info', 'warning', 'error', 'success'
    link: '/dashboard' // opcional
});
```

### Enviar para Unidade Organizacional (Broadcast)
Envia para todos os usuários que pertencem a uma OU.

```typescript
await this.notificationsService.sendToOrganizationalUnit(
    'uuid-da-org-unit',
    {
        title: 'Manutenção Programada',
        message: 'O sistema ficará indisponível domingo às 02:00.',
        type: 'warning'
    },
    true // recursive: true = inclui sub-unidades (todo o departamento)
);
```
