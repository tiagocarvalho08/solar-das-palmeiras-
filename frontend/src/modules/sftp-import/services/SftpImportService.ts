import { apiClient } from '../../../core/api/apiClient';

export interface SftpFile {
    id: string;
    filename: string;
    status: 'PENDING' | 'PROCESSING' | 'SUCCESS' | 'ERROR';
    error_message?: string;
    processed_at?: string;
    created_at: string;
}

export interface PaginatedResult<T> {
    data: T[];
    meta: {
        total: number;
        page: number;
        limit: number;
        lastPage: number;
    };
}

class SftpImportService {
    async getFiles(page = 1, limit = 10): Promise<PaginatedResult<SftpFile>> {
        const response = await apiClient.get('/sftp-import/files', {
            params: { page, limit },
        });
        return response.data;
    }

    async triggerScan(): Promise<void> {
        await apiClient.post('/sftp-import/scan');
    }

    async getStatus(): Promise<{ isConnected: boolean }> {
        const response = await apiClient.get('/sftp-import/status');
        return response.data;
    }

    async downloadFile(id: string, filename: string): Promise<void> {
        console.log(`[SFTP] Iniciando download do arquivo: ${filename} (ID: ${id})`);
        try {
            const response = await apiClient.get(`/sftp-import/${id}/download`, {
                responseType: 'blob',
            });
            
            console.log(`[SFTP] Arquivo recebido com sucesso, gerando link de download...`);
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', filename);
            document.body.appendChild(link);
            link.click();
            link.parentNode?.removeChild(link);
            window.URL.revokeObjectURL(url);
        } catch (error: any) {
            console.error('[SFTP] Erro no downloadFile:', error);
            if (error.response) {
                console.error('[SFTP] Status do erro:', error.response.status);
                console.error('[SFTP] Dados do erro:', error.response.data);
            }
            throw error;
        }
    }
}

export default new SftpImportService();
