# Módulo de Permissões

## Objetivo
O módulo de **Permissões** implementa a lógica de Controle de Acesso Baseado em Requisição (Request-Based Access Control). Diferente de sistemas estáticos, ele permite que usuários solicitem permissões específicas, que sujeitas a aprovação por gestores, concedem acesso a recursos por tempo determinado ou indeterminado.

## Funcionalidades Principais
*   **Solicitação de Acesso**: Fluxo para usuários pedirem permissões com justificativa.
*   **Fluxo de Aprovação**: Gestores analisam (aprovam/negam) solicitações de seus subordinados.
*   **Gestão de Validade**: Permissões podem ter data de expiração automática.
*   **Revogação**: Funcionalidades para revogar acesso (pelo gestor ou pelo próprio usuário).
*   **Cron Jobs**: Processos automáticos para limpar permissões expiradas.

## Regras de Negócio
1.  **Hierarquia de Aprovação**:
    *   A aprovação deve ser realizada pelo **Gestor da Unidade Organizacional** do solicitante.
    *   Se o usuário for gestor de sua unidade, a aprovação escala para o gestor da unidade pai (superior).
2.  **Auto-Aprovação (Root Manager)**:
    *   Se o usuário for um "Gestor Raiz" (gestor de uma unidade sem pai), suas próprias solicitações são **automaticamente aprovadas**.
3.  **Validade e Expiração**:
    *   O sistema verifica a cada minuto (`Cron`) se há permissões expiradas e as revoga automaticamente, notificando o usuário.
    *   Solicitações pendentes por muito tempo (configurável, padrão 7 dias) são marcadas como `EXPIRED`.
4.  **Restrição de Posição**:
    *   Algumas permissões podem ser restritas a cargos (`Positions`) específicos. O sistema bloqueia a solicitação se o usuário não tiver o cargo adequado.
5.  **Reenvio (Resubmit)**:
    *   Solicitações negadas podem ser reenviadas, gerando um novo registro de histórico para garantir a rastreabilidade completa.
6.  **Auditoria Total**:
    *   Todas as ações (solicitar, aprovar, negar, revogar, expirar) geram logs de auditoria detalhados.
