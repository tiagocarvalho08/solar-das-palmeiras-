
export const notificationsEn = {
    moduleName: 'Notifications',
    config: {
        latestCount: 'Latest Notifications Count',
    },
    popover: {
        title: 'Notifications',
        new: 'new',
        empty: 'No notifications',
        viewAll: 'View all notifications'
    },
    page: {
        title: 'Notifications',
        subtitle: 'Manage your system notifications',
    },
    list: {
        title: 'Title',
        date: 'Date',
        empty: 'No notifications found'
    },
    filter: {
        all: 'All Notifications',
        unread: 'Unread Only',
    },
    actions: {
        markAsRead: 'Mark as read',
        markAllRead: 'Mark all as read',
        back: 'Back',
        send: 'Send Notification',
        sending: 'Sending...',
    },
    messages: {
        allMarkedRead: 'All notifications marked as read',
    },
    sender: {
        title: 'Send Notifications',
        subtitle: 'Manage your system notifications',
        targetSection: 'Target Selection',
        contentSection: 'Message Content',
        summary: 'Summary',
        errors: {
            noUser: 'Please select a user',
            noOu: 'Please select an Organizational Unit',
            noFile: 'Please upload a CSV file',
            sendFailed: 'Failed to send notifications',
        },
        submitToSeeResults: 'Submit the form to see results.',
        success: {
            title: 'Success',
            message: 'Successfully queued {{count}} notifications.',
        },
        errorsTitle: 'Errors',
        errorsMessage: 'Some targets could not be found.',
        stats: {
            processed: 'Processed:',
            success: 'Success:',
            failed: 'Failed:',
        },
        downloadReport: 'Download Report (.csv)',
    }
};

export const notificationsPt = {
    moduleName: 'Notificações',
    config: {
        latestCount: 'Quantidade Últimas Notificações',
    },
    popover: {
        title: 'Notificações',
        new: 'novas',
        empty: 'Nenhuma notificação',
        viewAll: 'Ver todas notificações'
    },
    page: {
        title: 'Notificações',
        subtitle: 'Gerencie as notificações do sistema',
    },
    list: {
        title: 'Título',
        date: 'Data',
        empty: 'Nenhuma notificação encontrada'
    },
    filter: {
        all: 'Todas as Notificações',
        unread: 'Apenas Não Lidas',
    },
    actions: {
        markAsRead: 'Marcar como lida',
        markAllRead: 'Marcar todas como lidas',
        back: 'Voltar',
        send: 'Enviar Notificação',
        sending: 'Enviando...',
    },
    messages: {
        allMarkedRead: 'Todas notificações marcadas como lidas',
    },
    sender: {
        title: 'Enviar Notificações',
        subtitle: 'Envie notificações para usuários, unidades ou via CSV',
        targetSection: 'Seleção de Alvo',
        contentSection: 'Conteúdo da Mensagem',
        summary: 'Resumo',
        errors: {
            noUser: 'Por favor selecione um usuário',
            noOu: 'Por favor selecione uma Unidade Organizacional',
            noFile: 'Por favor envie um arquivo CSV',
            sendFailed: 'Falha ao enviar notificações',
        },
        submitToSeeResults: 'Envie o formulário para ver os resultados.',
        success: {
            title: 'Sucesso',
            message: '{{count}} notificações na fila com sucesso.',
        },
        errorsTitle: 'Erros',
        errorsMessage: 'Alguns destinos não foram encontrados.',
        stats: {
            processed: 'Processados:',
            success: 'Sucesso:',
            failed: 'Falharam:',
        },
        downloadReport: 'Baixar Relatório (.csv)',
    }
};
