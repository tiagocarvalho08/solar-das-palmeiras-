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
