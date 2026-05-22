# Módulo de Email

## Objetivo
O módulo de **Email** é o gateway de comunicação externa da plataforma. Ele abstrai a complexidade de envio de emails, gerenciando provedores (SMTP, SendGrid), templates, logs e listas de bloqueio.

## Funcionalidades Principais
*   **Provedores Múltiplos**: Suporte nativo a envio via SMTP padrão ou API dedicada (ex: SendGrid).
*   **Templating & Rendering**: Sistema de templates dinâmicos com substituição de variáveis (`{{variavel}}`) e **Inlining de CSS dinâmico (Juice)** para compatibilidade total com Gmail/Outlook.
*   **Blocklist**: Mecanismo de segurança para impedir envio a endereços inválidos ou que solicitaram descadastro.
*   **Logs & Auditoria**: Rastreabilidade total de envios e auditoria de alterações em templates e configurações via módulo `Audit`.

## Regras de Negócio
1.  **Verificação de Blocklist**:
    *   Antes de qualquer envio, o sistema verifica se o destinatário consta na `EmailBlocklist`. Se sim, o envio é abortado e logado como `BLOCKED`.
2.  **Configuração Dinâmica**:
    *   As credenciais (Host, User, Pass, API Key) são obtidas do módulo de `Configuration`. A troca de provedor é imediata e não requer restart.
3.  **Fallback de Template**:
    *   Se uma chave de template for informada mas não encontrada, o sistema tenta enviar apenas o corpo texto/html fornecido no contexto, ou loga um erro (dependendo da severidade).
4.  **Substituição de Variáveis**:
    *   O motor de renderização é simples e substitui todas as ocorrências de `{{key}}` pelos valores do contexto.
5.  **Log & Auditoria Obrigatória**:
    *   Todo disparo gera um registro em `EmailLog`.
    *   Toda alteração em templates, headers ou footers é auditada via `AuditService` para governança corporativa.
6.  **Compatibilidade de Design**:
    *   O motor de envio injeta automaticamente o CSS Inline em tempo real, permitindo que layouts complexos (como o orange-theme) funcionem em todos os clientes de e-mail.

## Como Utilizar (Desenvolvedores)

### Injetar o Serviço
```typescript
import { EmailService } from '../email/email.service';

constructor(
    private readonly emailService: EmailService
) {}
```

### Enviar Email Simples (Sem Template)
Útil para alertas rápidos ou testes, onde não há template cadastrado.

```typescript
await this.emailService.sendEmail({
    to: 'usuario@empresa.com',
    subject: 'Bem-vindo ao Sistema',
    body: '<p>Olá, seu acesso foi liberado.</p>', // Conteúdo HTML direto
    context: {} // Vazio pois não há variáveis
});
```

### Enviar Email com Template
A forma recomendada para comunicações padrão.

```typescript
// Exemplo: Template 'welcome-email' definido com "Olá {{name}}, sua senha é {{password}}"
await this.emailService.sendEmail({
    to: 'novo.colaborador@empresa.com',
    subject: 'Acesso Criado', // Se omitido, pode usar o assunto do template
    template: 'welcome-email',
    context: {
        name: 'Carlos Silva',
        password: 'senha-temporaria'
    }
});
```
