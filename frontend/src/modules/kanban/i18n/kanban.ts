export const kanban = {
    // Squads
    squad: {
        title: 'Squads',
        label: 'Squad',
        new: 'Nova Squad',
        edit: 'Editar Squad',
        name: 'Nome',
        namePlaceholder: 'Digite o nome da squad',
        nameRequired: 'O nome da squad é obrigatório',
        objective: 'Objetivo',
        objectivePlaceholder: 'Descreva o objetivo desta squad',
        membersCount: 'Membros',
        manageMembers: 'Gerenciar Membros',
        manageSprints: 'Gerenciar Sprints',

        // CRUD Messages
        createSuccess: 'Squad criada com sucesso',
        updateSuccess: 'Squad atualizada com sucesso',
        deleteSuccess: 'Squad removida com sucesso',
        deleteTitle: 'Remover Squad',
        deleteMessage: 'Tem certeza que deseja remover a squad "{{name}}"? Esta ação não pode ser desfeita.',

        // Members
        membersTitle: 'Membros da Squad: {{name}}',
        searchUser: 'Buscar usuário...',
        addMember: 'Adicionar',
        removeMember: 'Remover Membro',
        memberAdded: 'Membro adicionado com sucesso',
        memberRemoved: 'Membro removido com sucesso',
        noMembers: 'Esta squad ainda não possui membros',
    },

    // Sprints
    sprint: {
        title: 'Sprints',
        label: 'Sprint',
        new: 'Nova Sprint',
        edit: 'Editar Sprint',
        name: 'Nome',
        namePlaceholder: 'Ex: Sprint 1',
        nameRequired: 'O nome da sprint é obrigatório',
        goal: 'Objetivo',
        goalPlaceholder: 'Descreva o objetivo desta sprint',
        startDate: 'Data de Início',
        endDate: 'Data de Fim',
        dateRequired: 'As datas são obrigatórias',
        copyLanes: 'Copiar raias da sprint anterior',
        active: 'Ativa',
        inactive: 'Inativa',
        activate: 'Ativar Sprint',
        manageLanes: 'Gerenciar Raias',

        // CRUD Messages
        createSuccess: 'Sprint criada com sucesso',
        updateSuccess: 'Sprint atualizada com sucesso',
        deleteSuccess: 'Sprint removida com sucesso',
        activateSuccess: 'Sprint ativada com sucesso',
        deleteTitle: 'Remover Sprint',
        deleteMessage: 'Tem certeza que deseja remover a sprint "{{name}}"? Todas as raias e cards serão removidos.',
        noSprints: 'Esta squad ainda não possui sprints',
        open: 'Aberta',
        closed: 'Encerrada',
        close: 'Encerrar',
        closeTitle: 'Encerrar Sprint',
        closeMessage: 'Tem certeza que deseja encerrar a sprint "{{name}}"?',
        closeSuccess: 'Sprint encerrada com sucesso',
        migrateCards: 'Migrar cards pendentes para a próxima sprint',
        targetSprint: 'Sprint de Destino',
        selectTarget: 'Selecione a sprint...',
        noAvailableSprint: 'Nenhuma sprint ativa ou aberta disponível',
        enter: 'Entrar',
    },

    // Lanes
    lane: {
        title: 'Raias',
        new: 'Nova Raia',
        edit: 'Editar Raia',
        name: 'Nome',
        namePlaceholder: 'Ex: To Do, In Progress, Done',
        nameRequired: 'O nome da raia é obrigatório',
        backlog: 'Backlog',
        order: 'Ordem',
        reorder: 'Reordenar Raias',

        // CRUD Messages
        createSuccess: 'Raia criada com sucesso',
        updateSuccess: 'Raia atualizada com sucesso',
        deleteSuccess: 'Raia removida com sucesso',
        reorderSuccess: 'Raias reordenadas com sucesso',
        deleteTitle: 'Remover Raia',
        deleteMessage: 'Tem certeza que deseja remover a raia "{{name}}"? Todos os cards serão movidos para o Backlog.',
        cannotDeleteBacklog: 'A raia de Backlog não pode ser removida',
        noLanes: 'Esta sprint ainda não possui raias além do Backlog',
    },

    // Common
    common: {
        back: 'Voltar',
        loading: 'Carregando...',
        save: 'Salvar',
        cancel: 'Cancelar',
        create: 'Criar',
        edit: 'Editar',
        delete: 'Excluir',
        details: 'Detalhes',
        send: 'Enviar',
        yes: 'Sim',
        no: 'Não',
        unassigned: 'Não atribuído',
        noDescription: 'Sem descrição',
        error: 'Ocorreu um erro',
        clickToEdit: 'Clique para editar',
        clickOutsideToSave: 'Clique fora para salvar',
    },

    // Cards
    card: {
        title: 'Cards',
        new: 'Novo Card',
        edit: 'Editar Card',
        titleLabel: 'Título',
        description: 'Descrição',
        points: 'Pontos',
        priority: 'Prioridade',
        targetDate: 'Data Alvo',
        isCommunity: 'Comunidade',
        noCards: 'Nenhum card nesta raia',
        assignee: 'Responsável',
        deleteConfirm: 'Tem certeza que deseja remover este card?',
        invalidDate: 'A data alvo deve ser uma data válida',
        createSuccess: 'Card criado com sucesso',
        updateSuccess: 'Card atualizado com sucesso',
        deleteSuccess: 'Card removido com sucesso',
    },


    // Comments
    comment: {
        title: 'Comentários',
        internal: 'Anotação Interna',
        public: 'Público',
        add: 'Adicionar comentário',
        placeholder: 'Escreva um comentário...',
    },

    // Errors
    error: {
        fetchBoard: 'Erro ao carregar o quadro',
        fetchCard: 'Erro ao carregar os detalhes do card',
        sprintNotFound: 'Sprint não encontrada',
    },
};


