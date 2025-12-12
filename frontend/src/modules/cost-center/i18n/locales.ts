export const costCenterEn = {
    title: 'Cost Centers',
    subtitle: 'Manage your organization cost centers',
    list: {
        code: 'Code',
        name: 'Name',
        status: 'Status',
        createdAt: 'Created At',
        actions: 'Actions',
        empty: 'No cost centers found',
    },
    form: {
        titleNew: 'New Cost Center',
        titleEdit: 'Edit Cost Center',
        code: 'Code',
        name: 'Name',
        description: 'Description',
        isActive: 'Active',
        placeholders: {
            code: 'e.g. CC-001',
            name: 'e.g. IT Department',
            description: 'Optional description',
        },
    },
    status: {
        all: 'All Status',
        active: 'Active',
        inactive: 'Inactive',
    },
    actions: {
        new: 'New Cost Center',
        edit: 'Edit',
        save: 'Save',
        cancel: 'Cancel',
        inactivate: 'Inactivate',
        activate: 'Activate',
    },
    messages: {
        saveSuccess: 'Cost center saved successfully',
        statusSuccess: 'Status updated successfully',
        saveError: 'Failed to save cost center',
        loadError: 'Failed to load data',
        confirmChangeTitle: 'Change Status?',
        confirmChangeMessage: 'Are you sure you want to change the status of this cost center?',
    },
    validation: {
        required: 'Code and Name are required',
    }
};

export const costCenterPt = {
    title: 'Centros de Custo',
    subtitle: 'Gerencie os centros de custo da sua organização',
    list: {
        code: 'Código',
        name: 'Nome',
        status: 'Status',
        createdAt: 'Criado em',
        actions: 'Ações',
        empty: 'Nenhum centro de custo encontrado',
    },
    form: {
        titleNew: 'Novo Centro de Custo',
        titleEdit: 'Editar Centro de Custo',
        code: 'Código',
        name: 'Nome',
        description: 'Descrição',
        isActive: 'Ativo',
        placeholders: {
            code: 'ex: CC-001',
            name: 'ex: Departamento de TI',
            description: 'Descrição opcional',
        },
    },
    status: {
        all: 'Todos os Status',
        active: 'Ativos',
        inactive: 'Inativos',
    },
    actions: {
        new: 'Novo Centro de Custo',
        edit: 'Editar',
        save: 'Salvar',
        cancel: 'Cancelar',
        inactivate: 'Inativar',
        activate: 'Ativar',
    },
    messages: {
        saveSuccess: 'Centro de custo salvo com sucesso',
        statusSuccess: 'Status atualizado com sucesso',
        saveError: 'Falha ao salvar centro de custo',
        loadError: 'Falha ao carregar dados',
        confirmChangeTitle: 'Alterar Status?',
        confirmChangeMessage: 'Tem certeza que deseja alterar o status deste centro de custo?',
    },
    validation: {
        required: 'Código e Nome são obrigatórios',
    }
};
