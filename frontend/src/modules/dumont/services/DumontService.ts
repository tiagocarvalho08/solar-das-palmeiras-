import { apiClient } from '../../../core/api/apiClient';
import type { Workflow, ChatMessage } from '../types';

export const DumontService = {
    async getHistory(showDeleted = false, accountId?: string): Promise<Workflow[]> {
        // TODO: obter userId do contexto de auth
        const userId = 'current';
        const response = await apiClient.get(`/dumont/history/${userId}`, {
            params: { deleted: showDeleted, accountId }
        });
        return response.data;
    },

    async getWorkflow(id: string): Promise<Workflow> {
        const response = await apiClient.get(`/dumont/${id}`);
        return response.data;
    },

    async startWorkflow(title: string, accountId?: string): Promise<Workflow> {
        // TODO: obter userId do contexto de auth
        const userId = 'current';
        const response = await apiClient.post('/dumont/start', { title, userId, accountId });
        return response.data;
    },

    async sendMessage(workflowId: string, content: string, files?: File[]): Promise<ChatMessage> {
        if (files && files.length > 0) {
            const formData = new FormData();
            formData.append('content', content);
            files.forEach(file => formData.append('files', file));
            const response = await apiClient.post(`/dumont/message/${workflowId}`, formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });
            return response.data;
        } else {
            const response = await apiClient.post(`/dumont/message/${workflowId}`, { content });
            return response.data;
        }
    },

    async stopWorkflow(workflowId: string): Promise<void> {
        await apiClient.post(`/dumont/${workflowId}/stop`);
    },

    async deleteWorkflow(workflowId: string): Promise<void> {
        await apiClient.post(`/dumont/${workflowId}/delete`);
    },

    async restoreWorkflow(workflowId: string): Promise<void> {
        await apiClient.post(`/dumont/${workflowId}/restore`);
    },

    async getGithubConfig(): Promise<any> {
        const response = await apiClient.get('/dumont/admin/config/github');
        return response.data;
    },

    async saveGithubConfig(data: any): Promise<void> {
        await apiClient.post('/dumont/admin/config/github', data);
    },

    async testGithubConnection(token: string): Promise<any> {
        const response = await apiClient.post('/dumont/admin/config/github/test', { token });
        return response.data;
    },

    async getAdminSteps(): Promise<any[]> {
        const response = await apiClient.get('/dumont/admin/steps');
        return response.data;
    },
    
    async reorderSteps(ids: string[]): Promise<void> {
        await apiClient.post('/dumont/admin/steps/reorder', { ids });
    }
};
