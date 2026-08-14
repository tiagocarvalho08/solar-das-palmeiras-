# Módulo de Unidades Organizacionais

## Objetivo
O módulo de **Unidades Organizacionais** modela a estrutura hierárquica da empresa (Departamentos, Áreas, Filiais). Ele define quem responde a quem, onde cada unidade está localizada e quem é seu gestor responsável.

## Funcionalidades Principais
*   **Gestão de Árvore**: Criação de hierarquias com Pai/Filho.
*   **Endereçamento**: Associação com múltiplos endereços (Matriz, Filiais).
*   **Gestão de Chefia**: Atribuição de gestores (Managers).
*   **Histórico de Gestão**: Registro de quem foi gestor e durante qual período.
*   **Centros de Custo**: Vínculo com centros de custo para fins contábeis.

## Regras de Negócio
1.  **Hierarquia e Ciclos**:
    *   Uma unidade não pode ser pai de si mesma, nem de seus descendentes (prevenção de ciclos).
2.  **Lógica de Gestor**:
    *   Ao atribuir um usuário como gestor de uma unidade:
        *   Ele é automaticamente transferido para essa unidade (se já não estiver nela).
        *   Se ele era gestor de outra unidade anteriormente, ele é removido desse cargo na unidade antiga.
    *   O histórico (`OrganizationalUnitManagerHistory`) é atualizado automaticamente (fecha validade do anterior, abre novo).
3.  **Validade**:
    *   Datas de início e fim (`start_date`, `end_date`) definem a vigência da unidade.
4.  **Endereços**:
    *   Relação Many-to-Many. Uma unidade pode ter vários endereços, e um endereço pode servir a várias unidades.
5.  **Exclusão**:
    *   Não é permitido excluir uma unidade que possua unidades filhas (deve-se remover ou reatribuir as filhas antes).
