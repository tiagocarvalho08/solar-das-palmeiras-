import { apiClient } from '../../../core/api/apiClient';

export const aiAssessmentApi = {
    register: async (data: { name: string; email: string; phone?: string; department?: string; role?: string }) => {
        const response = await apiClient.post('/ai-assessment/register', data);
        return response.data;
    },
    getInterview: async (token: string) => {
        const response = await apiClient.get('/ai-assessment/interview', { params: { token } });
        return response.data;
    },
    updateParticipant: async (id: string, data: any) => {
        const response = await apiClient.put(`/ai-assessment/participant/${id}`, data);
        return response.data;
    },
    sendChat: async (participantId: string, message: string) => {
        const response = await apiClient.post(`/ai-assessment/interview/${participantId}/chat`, { message });
        return response.data;
    },
    completeInterview: async (participantId: string) => {
        const response = await apiClient.post(`/ai-assessment/interview/${participantId}/complete`);
        return response.data;
    },
    getSummary: async (participantId: string) => {
        const response = await apiClient.get(`/ai-assessment/interview/${participantId}/summary`);
        return response.data;
    },
    getDashboard: async () => {
        const response = await apiClient.get('/ai-assessment/analytics/dashboard');
        return response.data;
    },
    getAudit: async (search?: string, page: number = 1) => {
        const response = await apiClient.get('/ai-assessment/analytics/audit', { params: { search, page } });
        return response.data;
    },
    getPains: async (search?: string, page: number = 1) => {
        const response = await apiClient.get('/ai-assessment/analytics/pains', { params: { search, page } });
        return response.data;
    },
    getOpportunities: async (search?: string, page: number = 1) => {
        const response = await apiClient.get('/ai-assessment/analytics/opportunities', { params: { search, page } });
        return response.data;
    },
    getInterviewMessages: async (id: string) => {
        const response = await apiClient.get(`/ai-assessment/analytics/interview/${id}/messages`);
        return response.data;
    },
    sendStrategicChat: async (question: string) => {
        const response = await apiClient.post('/ai-assessment/analytics/chat', { question });
        return response.data;
    },
    reprocessInterview: async (id: string) => {
        const response = await apiClient.post(`/ai-assessment/analytics/interview/${id}/reprocess`);
        return response.data;
    },
    deleteInterview: async (id: string) => {
        const response = await apiClient.post(`/ai-assessment/analytics/interview/${id}/delete`);
        return response.data;
    },
    resendInvite: async (id: string) => {
        const response = await apiClient.post(`/ai-assessment/analytics/interview/${id}/resend-invite`);
        return response.data;
    },
    clearAllData: async () => {
        const response = await apiClient.post('/ai-assessment/admin/clear-all-data');
        return response.data;
    },
    hardReset: async () => {
        const response = await apiClient.post('/ai-assessment/admin/hard-reset');
        return response.data;
    },
    reprocessAllInterviews: async () => {
        const response = await apiClient.post('/ai-assessment/admin/reprocess-all');
        return response.data;
    },
    consolidateReports: async () => {
        const response = await apiClient.post('/ai-assessment/admin/consolidate');
        return response.data;
    },
    exportInterviews: async () => {
        const response = await apiClient.get('/ai-assessment/admin/export-interviews');
        return response.data;
    },
    exportJson: async () => {
        const response = await apiClient.get('/ai-assessment/admin/export-interviews-json');
        return response.data;
    },
    exportPdfReport: async () => {
        const response = await apiClient.get('/ai-assessment/admin/export-report-pdf', { responseType: 'blob' });
        return response.data;
    },
    importChats: async (file: File) => {
        const formData = new FormData();
        formData.append('file', file);
        const response = await apiClient.post('/ai-assessment/admin/import-chats', formData, {
            headers: {
                'Content-Type': 'multipart/form-data'
            }
        });
        return response.data;
    },
    getSettings: async () => {
        const response = await apiClient.get('/ai-assessment/admin/settings');
        return response.data;
    },
    updateSettings: async (settings: any) => {
        const response = await apiClient.post('/ai-assessment/admin/settings', settings);
        return response.data;
    }
};
