import { apiClient } from '../../../core/api/apiClient';

const API_PATH = '/drive';

export interface DriveFileVersion {
    id: string;
    file_id: string;
    version_number: number;
    description: string;
    mime_type: string;
    size: number;
    adding_module: string;
    user_id?: string;
    user?: { id: string; fullName: string };
    created_at: string;
}

export interface DriveFile {
    id: string;
    name: string;
    description: string;
    access_type: 'public' | 'restricted';
    origin_module: string;
    current_version: number;
    metadata?: any;
    active: boolean;
    last_accessed_at?: string;
    is_purged: boolean;
    deleted_at?: string;
    created_at: string;
    updated_at: string;
    lastVersion?: DriveFileVersion;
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

export const driveApi = {
    findAll: async (params: any): Promise<PaginatedResult<DriveFile>> => {
        const response = await apiClient.get(API_PATH, { params });
        return response.data;
    },

    findOne: async (id: string): Promise<DriveFile> => {
        const response = await apiClient.get(`${API_PATH}/${id}`);
        return response.data;
    },

    getVersions: async (id: string): Promise<DriveFileVersion[]> => {
        const response = await apiClient.get(`${API_PATH}/${id}/versions`);
        return response.data;
    },

    upload: async (data: FormData): Promise<DriveFile> => {
        const response = await apiClient.post(`${API_PATH}/upload`, data, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
        return response.data;
    },

    uploadVersion: async (id: string, data: FormData): Promise<DriveFile> => {
        const response = await apiClient.post(`${API_PATH}/${id}/upload`, data, {
            headers: { 'Content-Type': 'multipart/form-data' }
        });
        return response.data;
    },

    update: async (id: string, data: Partial<DriveFile>): Promise<DriveFile> => {
        const response = await apiClient.patch(`${API_PATH}/${id}`, data);
        return response.data;
    },

    delete: async (id: string): Promise<void> => {
        await apiClient.delete(`${API_PATH}/${id}`);
    },

    download: async (id: string, fileName: string, version?: number) => {
        const url = version ? `${API_PATH}/${id}/versions/${version}/download` : `${API_PATH}/${id}/download`;
        const response = await apiClient.get(url, { responseType: 'blob' });

        // Tentar extrair nome real do arquivo do header Content-Disposition
        let finalFileName = fileName;
        const disposition = response.headers['content-disposition'];
        if (disposition && disposition.includes('filename=')) {
            const filenameMatch = disposition.match(/filename="?([^";]+)"?/);
            if (filenameMatch && filenameMatch[1]) {
                finalFileName = filenameMatch[1];
            }
        }

        // Se o fileName original não tinha extensão, garante baseada no Content-Type
        if (!finalFileName.includes('.')) {
            const contentType = response.headers['content-type'];
            if (contentType === 'application/pdf') finalFileName += '.pdf';
            else if (contentType?.startsWith('image/')) finalFileName += `.${contentType.split('/')[1]}`;
        }

        const blob = new Blob([response.data], { type: response.headers['content-type'] });
        const blobUrl = window.URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = blobUrl;
        link.setAttribute('download', finalFileName);
        document.body.appendChild(link);
        link.click();
        link.parentNode?.removeChild(link);
        window.URL.revokeObjectURL(blobUrl);
    },

    getDownloadUrl: (id: string, version?: number, inline: boolean = false) => {
        const baseUrl = '/api/v1/drive';
        let url = version ? `${baseUrl}/${id}/versions/${version}/download` : `${baseUrl}/${id}/download`;
        if (inline) {
            url += url.includes('?') ? '&inline=true' : '?inline=true';
        }
        return url;
    },

    getCleanupCandidates: async (days: number): Promise<DriveFile[]> => {
        const response = await apiClient.get(`${API_PATH}/cleanup-candidates`, { params: { days } });
        return response.data;
    },

    purge: async (ids: string[]): Promise<number> => {
        const response = await apiClient.post(`${API_PATH}/purge`, { ids });
        return response.data;
    }
};
