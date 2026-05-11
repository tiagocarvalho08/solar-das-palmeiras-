import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';

export const aiAssessmentApi = {
    register: async (data: { name: string; email: string; phone?: string; department?: string; role?: string }) => {
        const response = await axios.post(`${API_BASE_URL}/ai-assessment/register`, data);
        return response.data;
    },
    getInterview: async (token: string) => {
        const response = await axios.get(`${API_BASE_URL}/ai-assessment/interview`, { params: { token } });
        return response.data;
    },
    updateParticipant: async (id: string, data: any) => {
        const response = await axios.put(`${API_BASE_URL}/ai-assessment/participant/${id}`, data);
        return response.data;
    },
    sendChat: async (participantId: string, message: string) => {
        const response = await axios.post(`${API_BASE_URL}/ai-assessment/interview/${participantId}/chat`, { message });
        return response.data;
    },
    completeInterview: async (participantId: string) => {
        const response = await axios.post(`${API_BASE_URL}/ai-assessment/interview/${participantId}/complete`);
        return response.data;
    },
    getSummary: async (participantId: string) => {
        const response = await axios.get(`${API_BASE_URL}/ai-assessment/interview/${participantId}/summary`);
        return response.data;
    }
};
