# Módulo de Email

## Objetivo
O módulo de **Email** é o gateway de comunicação externa da plataforma. Ele abstrai a complexidade de envio de emails, gerenciando provedores (SMTP, SendGrid), templates, logs e listas de bloqueio.

## Funcionalidades Principais
*   **Provedores Múltiplos**: Suporte nativo a envio via SMTP padrão ou API dedicada (ex: SendGrid).
*   **Templating**: Sistema de templates dinâmicos com substituição de variáveis (`{{variavel}}`).
*   **Blocklist**: Mecanismo de segurança para impedir envio a endereços inválidos ou que solicitaram descadastro.
*   **Logs de Envio**: Rastreabilidade total (Enviado, Erro, Bloqueado).

## Regras de Negócio
1.  **Verificação de Blocklist**:
    *   Antes de qualquer envio, o sistema verifica se o destinatário consta na `EmailBlocklist`. Se sim, o envio é abortado e logado como `BLOCKED`.
2.  **Configuração Dinâmica**:
    *   As credenciais (Host, User, Pass, API Key) são obtidas do módulo de `Configuration`. A troca de provedor é imediata e não requer restart.
3.  **Fallback de Template**:
    *   Se uma chave de template for informada mas não encontrada, o sistema tenta enviar apenas o corpo texto/html fornecido no contexto, ou loga um erro (dependendo da severidade).
4.  **Substituição de Variáveis**:
    *   O motor de renderização é simples e substitui todas as ocorrências de `{{key}}` pelos valores do contexto.
5.  **Log Obrigatório**:
    *   Todo disparo, com sucesso ou falha, gera um registro em `EmailLog`.
