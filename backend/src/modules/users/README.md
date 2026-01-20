# Módulo de Gestão de Usuários

## Objetivo
O módulo de **Gestão de Usuários** é responsável por centralizar o gerenciamento de identidades, dados pessoais, perfis e vínculos organizacionais de todos os colaboradores do sistema. Ele serve como a fonte da verdade para informações de usuários e integra-se diretamente com os módulos de Autenticação e Unidades Organizacionais.

## Funcionalidades Principais
*   **Cadastro e Edição**: Criação e atualização de dados de usuários.
*   **Vínculo Organizacional**: Associação de usuários a Unidades Organizacionais e Cargos.
*   **Gestão de Status**: Controle de ciclo de vida (Convidado, Ativo, Inativo).
*   **Segurança**: Gestão de senhas (hash), MFA e tokens de recuperação.
*   **Hierarquia**: Identificação de subordinados e gestores.

## Regras de Negócio
1.  **Unicidade de Identificação**: O `username` deve ser único em todo o sistema.
2.  **Vínculo Organizacional Único**: Um usuário pode pertencer a apenas uma Unidade Organizacional por vez.
3.  **Movimentação e Gestão**:
    *   Ao transferir um usuário de unidade, se ele era gestor da unidade anterior, ele perde automaticamente essa atribuição.
    *   A transferência deve ser auditada e refletida na estrutura hierárquica.
4.  **Complexidade de Senha**: A definição de senha respeita as regras globais de complexidade configuradas no módulo de Autenticação.
5.  **Ciclo de Vida**:
    *   Usuários recém-criados iniciam com status `INVITED` (ou similar) até o primeiro acesso ou ativação.
    *   Usuários inativos perdem acesso imediato ao sistema.
6.  **Visibilidade e Privacidade**:
    *   Flags como `allow_profile_visibility` determinam se o usuário aparece em buscas públicas dentro da organização.
