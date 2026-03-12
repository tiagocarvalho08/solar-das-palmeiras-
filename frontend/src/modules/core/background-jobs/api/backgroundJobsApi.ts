import { apiClient } from '../../../../core/api/apiClient';

export interface BackgroundJob {
    id: string;
    type: string;
    payload: any;
    status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
    attempts: number;
    error?: string;
    created_at: string;
    updated_at: string;
}

export const backgroundJobsApi = {
    getJobs: async (params: { page: number; limit: number }) => {
        const response = await apiClient.get('/background-jobs', { params });
        return response.data;
    },

    retryJob: async (id: string) => {
        const response = await apiClient.post(`/background-jobs/${id}/retry`);
        return response.data;
    }
};
