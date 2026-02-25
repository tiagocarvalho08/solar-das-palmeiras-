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
    ranking: 'Ver Ranking',
    manageGoals: 'Importar / Ver Metas',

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
    },

    // ──────── Importação de Metas por Grupo ────────
    goals: {
        importTitle: 'Importar Metas por Grupo',
        historyTitle: 'Histórico de Importações',
        newImport: 'Nova Importação',
        importDescription: 'Faça upload de um arquivo CSV ou Excel com as metas dos participantes. Cada importação gera uma nova versão do ranking.',
        importButton: 'Importar',
        viewGoals: 'Ver Metas',
        viewHistory: 'Histórico de Importações',
        restore: 'Restaurar Versão',
        active: 'Ativa',
        inactive: 'Inativa',
        linked: 'Vinculado',
        notLinked: 'Não vinculado',
        records: 'registros',
        noImports: 'Nenhuma importação realizada para esta campanha.',
        uploadHint: 'Clique para selecionar um arquivo CSV ou Excel (.xlsx)',
        layoutTitle: 'Layout esperado do arquivo:',

        fields: {
            groupType: 'Grupo',
            goalType: 'Tipo de Meta',
            file: 'Arquivo (CSV ou Excel)',
        },

        placeholders: {
            groupType: 'Ex: Vendedor, Supervisor, Gerente...',
            selectGoalType: 'Selecione o tipo de meta...',
        },

        columns: {
            version: 'Versão',
            groupType: 'Grupo',
            goalType: 'Tipo Meta',
            status: 'Status',
            totalRecords: 'Registros',
            fileName: 'Arquivo',
            importedBy: 'Importado por',
            importedAt: 'Data',
            participantCode: 'Código',
            participantName: 'Nome',
            rankingPosition: 'Posição',
            score: 'Pontuação',
            groupName: 'Grupo',
            gapValue: 'GAP',
            linkedUser: 'Vínculo',
        },

        success: {
            import: 'Metas importadas com sucesso! Versão {{version}} com {{count}} registros.',
            restore: 'Versão restaurada com sucesso!',
        },

        errors: {
            invalidFileType: 'Tipo de arquivo inválido. Use CSV (.csv) ou Excel (.xlsx, .xls).',
            goalTypeRequired: 'O tipo de meta é obrigatório.',
            fileRequired: 'O arquivo é obrigatório.',
            importFailed: 'Erro ao importar metas. Verifique o arquivo e tente novamente.',
            fetchImports: 'Erro ao carregar histórico de importações.',
            fetchGoals: 'Erro ao carregar metas.',
            restoreFailed: 'Erro ao restaurar versão.',
        },
        backToCampaign: 'Voltar para Campanha',
    },
    customization: {
        title: 'Personalização Visual',
        description: 'Configure o logo e as cores da campanha para o ranking.',
        logo: 'Logo da Campanha',
        logoHint: 'PNG, JPG, WEBP ou SVG (recomendado: 400x200px)',
        color1: 'Cor Principal',
        color2: 'Cor Secundária',
        color3: 'Cor do Texto',
        previewHint: 'Preview das cores selecionadas',
    },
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
    ranking: 'View Ranking',
    manageGoals: 'Import / View Goals',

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
    },

    goals: {
        importTitle: 'Import Goals by Group',
        historyTitle: 'Import History',
        newImport: 'New Import',
        importDescription: 'Upload a CSV or Excel file with participant goals. Each import creates a new ranking version.',
        importButton: 'Import',
        viewGoals: 'View Goals',
        viewHistory: 'Import History',
        restore: 'Restore Version',
        active: 'Active',
        inactive: 'Inactive',
        linked: 'Linked',
        notLinked: 'Not linked',
        records: 'records',
        noImports: 'No imports found for this campaign.',
        uploadHint: 'Click to select a CSV or Excel file (.xlsx)',
        layoutTitle: 'Expected file layout:',

        fields: {
            groupType: 'Group',
            goalType: 'Goal Type',
            file: 'File (CSV or Excel)',
        },

        placeholders: {
            groupType: 'E.g.: Sales, Supervisor, Manager...',
        },

        columns: {
            version: 'Version',
            groupType: 'Group',
            goalType: 'Goal Type',
            status: 'Status',
            totalRecords: 'Records',
            fileName: 'File',
            importedBy: 'Imported by',
            importedAt: 'Date',
            participantCode: 'Code',
            participantName: 'Name',
            rankingPosition: 'Position',
            score: 'Score',
            groupName: 'Group',
            gapValue: 'GAP',
            linkedUser: 'Link',
        },

        success: {
            import: 'Goals imported successfully! Version {{version}} with {{count}} records.',
            restore: 'Version restored successfully!',
        },

        errors: {
            invalidFileType: 'Invalid file type. Use CSV (.csv) or Excel (.xlsx, .xls).',
            groupRequired: 'Group is required.',
            goalTypeRequired: 'Goal type is required.',
            fileRequired: 'File is required.',
            importFailed: 'Failed to import goals. Check the file and try again.',
            fetchImports: 'Failed to load import history.',
            fetchGoals: 'Failed to load goals.',
            restoreFailed: 'Failed to restore version.',
        },
    },
    customization: {
        title: 'Visual Customization',
        description: 'Configure logo and colors for the campaign ranking.',
        logo: 'Campaign Logo',
        logoHint: 'PNG, JPG, WEBP or SVG (recommended: 400x200px)',
        color1: 'Primary Color',
        color2: 'Secondary Color',
        color3: 'Text Color',
        previewHint: 'Preview of selected colors',
    },
};
