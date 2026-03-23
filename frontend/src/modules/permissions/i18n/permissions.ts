export const permissionsEn = {
    moduleName: 'Permissions',
    tabs: {
        request: 'Request',
        myRequests: 'My Requests',
        pending: 'Pending Approvals',
        myPermissions: 'My Active Permissions'
    },
    table: {
        id: 'ID',
        module: 'Module',
        name: 'Name',
        description: 'Description',
        status: 'Status',
        requestedAt: 'Requested at',
        expiresAt: 'Expires at',
        actions: 'Actions',
        searchPlaceholder: 'Search by name, module...'
    },
    status: {
        PENDING: 'Pending',
        APPROVED: 'Approved',
        DENIED: 'Denied',
        EXPIRED: 'Expired'
    },
    messages: {
        requestSuccess: 'Permission requested successfully',
        approveSuccess: 'Permission approved successfully',
        denySuccess: 'Permission denied successfully',
        denyReasonRequired: 'Denial reason is mandatory',
        justificationPlaceholder: 'Explain why you need this access...',
        confirmApprove: 'Are you sure you want to approve this request?',
        confirmDeny: 'Are you sure you want to deny this request?'
    },
    actions: {
        request: 'Request Access',
        approve: 'Approve',
        deny: 'Deny',
        resubmit: 'Resubmit',
        details: 'Details',
        cancel: 'Cancel',
        save: 'Save',
        confirm: 'Confirm'
    },
    team: {
        searchLabel: 'Search Collaborator',
        searchPlaceholder: 'Name, email...',
        myTeam: 'My Team',
        noJobTitle: 'No Job Title',
        noSubordinates: 'No subordinates found.',
        permissionsOf: 'Permissions of {{name}}',
        selectSubordinate: 'Select a collaborator to manage their permissions',
        editModalTitle: 'Edit Permission Validity',
        editing: 'Editing',
        permanentAccess: 'Permanent Access',
        newExpirationDate: 'New Expiration Date',
        revokeModalTitle: 'Confirm Revocation',
        confirmRevoke: 'Confirm Revocation',
        revokeMessage: 'Are you sure you want to revoke permission {{permission}} from {{user}}?',
        revokeWarning: 'This action will remove access immediately.'
    },
    selfRevoke: {
        buttonTitle: 'Revoke my permission',
        modalTitle: 'Revoke Permission',
        message: 'Are you sure you want to revoke your own permission {{permission}}? This action is irreversible.',
        success: 'Permission revoked successfully',
        error: 'Error revoking permission'
    },
    errors: {
        justificationRequired: 'Justification is required',
        justificationNotEmpty: 'Justification should not be empty',
        userAlreadyHasPermission: 'User already has this active permission'
    },
    groups: {
        title: 'Access Groups',
        newGroup: 'New Group',
        editGroup: 'Edit Group',
        name: 'Group Name',
        description: 'Description',
        status: 'Status',
        permissions: 'Group Permissions',
        addPermission: 'Add Permission',
        noGroups: 'No access groups found.',
        confirmDelete: 'Are you sure you want to delete this group?',
        saveSuccess: 'Group saved successfully',
        deleteSuccess: 'Group deleted successfully',
        manageUsers: 'Manage Users',
        assignToUser: 'Assign Groups to User',
        userGroups: 'User Groups'
    },
    home: {
        title: 'Role-Based Home',
        subtitle: 'Define the priority landing page for each access group',
        group: 'Group',
        path: 'Route Path',
        priority: 'Priority',
        saveSuccess: 'Home settings saved successfully',
        noConfigs: 'No home configurations found.',
        addConfig: 'Add Configuration',
        pathPlaceholder: 'Ex: /dashboard, /audit...',
        confirmSave: 'Do you want to save the new order and home paths?',
        moveUp: 'Move Up',
        moveDown: 'Move Down'
    }
};

export const permissionsPt = {
    moduleName: 'Permissões',
    tabs: {
        request: 'Solicitar',
        myRequests: 'Minhas Solicitações',
        pending: 'Aprovações Pendentes',
        myPermissions: 'Minhas Permissões',
        teamManagement: 'Gestão de Equipe'
    },
    table: {
        id: 'ID',
        module: 'Módulo',
        name: 'Nome',
        description: 'Descrição',
        status: 'Status',
        requestedAt: 'Solicitado em',
        expiresAt: 'Expira em',
        actions: 'Ações',
        searchPlaceholder: 'Buscar por nome, módulo...'
    },
    status: {
        PENDING: 'Pendente',
        APPROVED: 'Aprovado',
        DENIED: 'Negado',
        EXPIRED: 'Expirado'
    },
    messages: {
        requestSuccess: 'Solicitação de permissão enviada com sucesso',
        approveSuccess: 'Permissão aprovada com sucesso',
        denySuccess: 'Permissão negada com sucesso',
        denyReasonRequired: 'O motivo da negação é obrigatório',
        justificationPlaceholder: 'Explique por que você precisa deste acesso...',
        confirmApprove: 'Tem certeza que deseja aprovar esta solicitação?',
        confirmDeny: 'Tem certeza que deseja negar esta solicitação?'
    },
    actions: {
        request: 'Solicitar Acesso',
        approve: 'Aprovar',
        deny: 'Negar',
        resubmit: 'Reenviar',
        details: 'Detalhes',
        cancel: 'Cancelar',
        save: 'Salvar',
        confirm: 'Confirmar'
    },
    team: {
        searchLabel: 'Buscar Colaborador',
        searchPlaceholder: 'Nome, email...',
        myTeam: 'Minha Equipe',
        noJobTitle: 'Sem cargo',
        noSubordinates: 'Nenhum subordinado encontrado.',
        permissionsOf: 'Permissões de {{name}}',
        selectSubordinate: 'Selecione um colaborador para gerenciar suas permissões',
        editModalTitle: 'Editar Validade da Permissão',
        editing: 'Editando',
        permanentAccess: 'Acesso Permanente',
        newExpirationDate: 'Nova Data de Expiração',
        revokeModalTitle: 'Confirmar Revogação',
        confirmRevoke: 'Confirmar Revogação',
        revokeMessage: 'Tem certeza que deseja revogar a permissão {{permission}} de {{user}}?',
        revokeWarning: 'Esta ação removerá o acesso imediatamente.'
    },
    selfRevoke: {
        buttonTitle: 'Revogar minha permissão',
        modalTitle: 'Revogar Permissão',
        message: 'Tem certeza que deseja revogar sua própria permissão {{permission}}? Esta ação é irreversível.',
        success: 'Permissão revogada com sucesso',
        error: 'Erro ao revogar permissão'
    },
    errors: {
        justificationRequired: 'A justificativa é obrigatória',
        justificationNotEmpty: 'A justificativa não pode estar vazia',
        userAlreadyHasPermission: 'O usuário já possui esta permissão ativa'
    },
    groups: {
        title: 'Grupos de Acesso',
        newGroup: 'Novo Grupo',
        editGroup: 'Editar Grupo',
        name: 'Nome do Grupo',
        description: 'Descrição',
        status: 'Status',
        permissions: 'Permissões do Grupo',
        addPermission: 'Adicionar Permissão',
        noGroups: 'Nenhum grupo de acesso encontrado.',
        confirmDelete: 'Tem certeza que deseja excluir este grupo?',
        saveSuccess: 'Grupo salvo com sucesso',
        deleteSuccess: 'Grupo excluído com sucesso',
        manageUsers: 'Gerenciar Usuários',
        assignToUser: 'Vincular Grupos ao Usuário',
        userGroups: 'Grupos do Usuário'
    },
    home: {
        title: 'Home por Grupo',
        subtitle: 'Defina a página inicial prioritária para cada grupo de acesso',
        group: 'Grupo',
        path: 'Caminho (Rota)',
        priority: 'Prioridade',
        saveSuccess: 'Configurações de Home salvas com sucesso',
        noConfigs: 'Nenhuma configuração de Home encontrada.',
        addConfig: 'Adicionar Configuração',
        pathPlaceholder: 'Ex: /dashboard, /audit...',
        confirmSave: 'Deseja salvar a nova ordem e caminhos de Home?',
        moveUp: 'Mover para cima',
        moveDown: 'Mover para baixo'
    }
};
