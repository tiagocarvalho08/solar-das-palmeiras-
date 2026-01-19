# Módulo de Notificações

O módulo de **Notificações** gerencia a comunicação assíncrona com os usuários, permitindo o envio de alertas, avisos e mensagens de sistema.

## Funcionalidades Principais

*   **Central de Notificações**: Menu superior com lista de notificações não lidas.
*   **Tipos de Notificação**: Suporte a INFO, WARNING, SUCCESS, ERROR.
*   **Leitura**: Marcação de leitura individual ou "Marcar todas como lidas".
*   **Real-time**: Estrutura preparada para integração futura com WebSockets.

## Integrações

*   **Permissions**: Notificações automáticas ao solicitar/aprovar permissões.
*   **System**: Alertas de manutenção ou erros críticos.

## Detalhes Técnicos

*   **Entidade**: `Notification`
*   **Tabela**: `notifications`
*   **Dependências**: `users`.
