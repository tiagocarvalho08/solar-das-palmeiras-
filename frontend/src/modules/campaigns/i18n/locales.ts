export const campaignsPt = {
    title: 'Campanhas',
    description: 'Gestão de campanhas BRAVO com vigência e estados controlados.',
    new: 'Nova Campanha',
    edit: 'Editar Campanha',
    editDescription: 'Altere as informações abaixo para atualizar a campanha.',
    newDescription: 'Preencha as informações para criar uma nova campanha.',
    searchPlaceholder: 'Buscar por nome ou descrição...',
    noCampaigns: 'Nenhuma campanha encontrada.',
    deleteConfirmTitle: 'Excluir Campanha',
    deleteConfirmMessage: 'Tem certeza que deseja excluir esta campanha? Esta ação não pode ser desfeita (exclusão lógica).',

    fields: {
        name: 'Nome da Campanha',
        description: 'Descrição / Detalhamento',
        status: 'Status',
        type: 'Modalidade',
        startDate: 'Início da Vigência',
        endDate: 'Fim da Vigência',
        bravoResponsible: 'Responsável BRAVO',
        clientUnit: 'Unidade Cliente',
        clientResponsible: 'Responsável no Cliente',
    },

    placeholders: {
        name: 'Ex: Black Friday 2026',
        description: 'Detalhes sobre metas, premiações...',
        responsible: 'Selecione o usuário...',
        unit: 'Selecione a unidade...',
    },

    filters: {
        allStatus: 'Todos os Status',
    },

    success: {
        create: 'Campanha criada com sucesso!',
        update: 'Campanha atualizada com sucesso!',
        delete: 'Campanha removida com sucesso!',
    },

    errors: {
        fetch: 'Erro ao carregar campanhas. Tente novamente.',
        fetchOne: 'Erro ao carregar dados da campanha.',
        save: 'Erro ao salvar campanha. Verifique os campos e tente novamente.',
        delete: 'Erro ao excluir campanha. Tente novamente.',
        invalidDates: 'A data de início não pode ser posterior à data de término.',
        validation: 'Por favor, corrija os campos destacados antes de salvar.',
        required: {
            name: 'O nome da campanha é obrigatório.',
            status: 'O status é obrigatório.',
            type: 'A modalidade é obrigatória.',
            startDate: 'A data de início é obrigatória.',
            endDate: 'A data de término é obrigatória.',
            bravoResponsible: 'O responsável BRAVO é obrigatório.',
            clientUnit: 'A unidade cliente é obrigatória.',
            clientResponsible: 'O responsável no cliente é obrigatório.',
        },
        server: {
            badRequest: 'Dados inválidos. Verifique os campos preenchidos.',
            notFound: 'Campanha não encontrada.',
            conflict: 'Conflito: a campanha já existe ou está em uso.',
            internal: 'Erro interno no servidor. Tente novamente mais tarde.',
            network: 'Erro de conexão. Verifique sua internet.',
        }
    }
};

export const campaignsEn = {
    title: 'Campaigns',
    description: 'BRAVO campaign management with controlled states and duration.',
    new: 'New Campaign',
    edit: 'Edit Campaign',
    editDescription: 'Change the information below to update the campaign.',
    newDescription: 'Fill in the information to create a new campaign.',
    searchPlaceholder: 'Search by name or description...',
    noCampaigns: 'No campaigns found.',
    deleteConfirmTitle: 'Delete Campaign',
    deleteConfirmMessage: 'Are you sure you want to delete this campaign? This action cannot be undone.',

    fields: {
        name: 'Campaign Name',
        description: 'Description / Details',
        status: 'Status',
        type: 'Type',
        startDate: 'Start Date',
        endDate: 'End Date',
        bravoResponsible: 'BRAVO Responsible',
        clientUnit: 'Client Unit',
        clientResponsible: 'Client Responsible',
    },

    placeholders: {
        name: 'Ex: Black Friday 2026',
        description: 'Details about goals, prizes...',
        responsible: 'Select user...',
        unit: 'Select unit...',
    },

    filters: {
        allStatus: 'All Statuses',
    },

    success: {
        create: 'Campaign created successfully!',
        update: 'Campaign updated successfully!',
        delete: 'Campaign deleted successfully!',
    },

    errors: {
        fetch: 'Failed to load campaigns. Please try again.',
        fetchOne: 'Failed to load campaign data.',
        save: 'Failed to save campaign. Check the fields and try again.',
        delete: 'Failed to delete campaign. Please try again.',
        invalidDates: 'Start date cannot be after end date.',
        validation: 'Please fix the highlighted fields before saving.',
        required: {
            name: 'Campaign name is required.',
            status: 'Status is required.',
            type: 'Type is required.',
            startDate: 'Start date is required.',
            endDate: 'End date is required.',
            bravoResponsible: 'BRAVO responsible is required.',
            clientUnit: 'Client unit is required.',
            clientResponsible: 'Client responsible is required.',
        },
        server: {
            badRequest: 'Invalid data. Check the fields provided.',
            notFound: 'Campaign not found.',
            conflict: 'Conflict: campaign already exists or is in use.',
            internal: 'Internal server error. Please try again later.',
            network: 'Connection error. Check your internet.',
        }
    }
};
