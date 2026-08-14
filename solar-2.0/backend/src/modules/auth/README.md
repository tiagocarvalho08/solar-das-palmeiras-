# Módulo de Autenticação (Auth)

## Objetivo
O módulo de **Autenticação** gerencia a segurança de acesso ao sistema, incluindo login, emissão de tokens (JWT), validação de senhas e autenticação multifator (MFA). Ele atua como o gatekeeper, garantindo que apenas usuários identificados e autorizados acessem os recursos.

## Funcionalidades Principais
*   **Login Seguro**: Autenticação via usuário e senha com hash seguro (bcrypt).
*   **Gestão de Tokens**: Emissão e validação de JWT (JSON Web Tokens) para sessão.
*   **MFA (Multi-Factor Authentication)**: Suporte a TOTP (Google Authenticator, etc.) com fluxos de configuração e validação.
*   **Política de Senhas**: Validação centralizada de complexidade de senhas.
*   **Integração Social**: Suporte a login social (Google, etc.).

## Regras de Negócio
1.  **Política de Senhas Configurável**:
    *   O sistema consulta o módulo de `Configuration` para aplicar regras globais: comprimento mínimo, caracteres especiais, maiúsculas, números e proibição de sequências repetidas.
2.  **Autenticação Multifator (MFA)**:
    *   **Global**: Pode ser ativado ou desativado globalmente via configuração.
    *   **Enforcement**: Se a configuração `mfa_enforce_setup` estiver ativa, usuários sem MFA configurado serão solicitados a configurá-lo no login.
    *   **Desvio**: Se o MFA global estiver desligado, todas as verificações são puladas, mesmo para usuários que o tenham configurado individualmente.
3.  **Auditoria de Acesso**:
    *   Todos os eventos de login (sucesso, falha, desafio MFA) são registrados no módulo de Auditoria.
    *   Falhas consecutivas podem ser monitoradas (embora o bloqueio explícito não esteja detalhado neste escopo, a auditoria permite detecção).
4.  **Sessão e Timeout**:
    *   A validade do token é configurável (`session_timeout`).
    *   A funcionalidade "Lembrar-me" estende a validade do token significativamente (ex: 30 dias vs 60 minutos).
