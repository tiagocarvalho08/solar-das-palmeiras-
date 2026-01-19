# Módulo de Gestão de Usuários

O módulo de **Usuários** é responsável pelo gerenciamento de identidades, acesso e segurança da plataforma. Ele fornece funcionalidades para cadastro, edição, desativação e controle de permissões de usuários.

## Funcionalidades Principais

*   **Listagem de Usuários**: Visualização tabular com suporte a filtros, ordenação e paginação.
*   **Cadastro Simplificado**: Formulário intuitivo com validação em tempo real.
*   **Controle de Acesso**: Associação de usuários a **Perfis (Roles)** e **Unidades Organizacionais**.
*   **Status do Usuário**: Controle de ativação/desativação de contas.
*   **Avatar**: Suporte a upload de avatar ou geração automática de iniciais.

## Integrações

*   **Audit**: Todas as operações de criação e edição geram logs de auditoria automáticos.
*   **Auth**: Integração direta com o sistema de autenticação via JWT.
*   **Permissions**: Utiliza o guard de permissões globais (ex: `viewUsers`, `manageUsers`).

## Detalhes Técnicos

*   **Entidade**: `User`
*   **Tabela**: `users`
*   **Dependências**: `auth`, `organizational-unit`, `permissions`.
