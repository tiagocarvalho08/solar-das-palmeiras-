export const sftpTranslations = {
    pt: {
        config: {
            title: 'Importação SFTP',
            host: 'Endereço do Servidor SFTP (Host)',
            port: 'Porta do Servidor SFTP',
            user: 'Usuário de Conexão',
            pass: 'Senha',
            remote_dir: 'Diretório Remoto (Scanner)',
            processed_dir: 'Diretório de Processados'
        },
        dashboard: {
            title: 'Importação SFTP',
            description: 'Monitore e gerencie o recebimento de arquivos de clientes via servidor SFTP.'
        },
        menu: {
            dashboard: 'Importação SFTP'
        },
        actions: {
            scan_now: 'Sincronizar Agora'
        },
        scan_triggered: 'Sincronização Iniciada',
        scan_triggered_msg: 'Buscando novos arquivos no servidor SFTP...',
        table: {
            date: 'Data/Hora',
            filename: 'Arquivo',
            status: 'Status',
            actions: 'Ações'
        },
        status: {
            pending: 'Pendente',
            processing: 'Processando',
            success: 'Concluído',
            error: 'Erro'
        },
        stats: {
            total_files: 'Total de Arquivos',
            success_rate: 'Taxa de Sucesso',
            active_server: 'Servidor Ativo'
        },
        errors: {
            load_failed: 'Falha ao carregar arquivos',
            scan_failed: 'Falha ao iniciar sincronização'
        }
    }
};
