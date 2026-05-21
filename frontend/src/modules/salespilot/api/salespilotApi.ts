import { apiClient } from '../../../core/api/apiClient';

export const LeadStatus = {
    NEW: 'NEW',
    CONTACT: 'CONTACT',
    NEGOTIATION: 'NEGOTIATION',
    WON: 'WON',
    LOST: 'LOST',
} as const;

export type LeadStatus = typeof LeadStatus[keyof typeof LeadStatus];

export interface LeadProduct {
    id: string;
    name: string;
    value: number;
}

export interface Lead {
    id: string;
    name: string;
    company?: string;
    whatsapp?: string;
    email?: string;
    status: LeadStatus;
    tags?: string;
    responsibleId?: string;
    responsible?: { name: string, fullName?: string };
    aiSummary?: string;
    behavioralAnalysis?: string;
    closureProbability?: number;
    negotiationValue?: number;
    saleDate?: string;
    isAiManaged?: boolean;
    products?: LeadProduct[];
    interactions?: any[];
    createdAt: string;
}

export const salespilotApi = {
    getLeads: async (): Promise<Lead[]> => {
        const response = await apiClient.get('/salespilot/leads');
        return response.data;
    },
    getAllTags: async (): Promise<string[]> => {
        const response = await apiClient.get('/salespilot/leads/tags');
        return response.data;
    },
    createLead: async (data: any) => {
        const response = await apiClient.post('/salespilot/leads', data);
        return response.data;
    },
    getNextActions: async (id: string) => {
        const response = await apiClient.get(`/salespilot/leads/${id}/next-actions`);
        return response.data;
    },
    enrollLead: async (id: string, campaignId: string) => {
        const response = await apiClient.post(`/salespilot/leads/${id}/enroll`, { campaignId });
        return response.data;
    },
    personalizeAction: async (id: string, campaignId: string) => {
        const response = await apiClient.get(`/salespilot/leads/${id}/campaigns/${campaignId}/personalize`);
        return response.data;
    },
    completeAction: async (id: string, campaignId: string, content?: string) => {
        const response = await apiClient.post(`/salespilot/leads/${id}/campaigns/${campaignId}/complete`, { content });
        return response.data;
    },
    addInteraction: async (id: string, type: string, content: string, metadata?: any) => {
        const response = await apiClient.post(`/salespilot/leads/${id}/interactions`, { type, content, metadata });
        return response.data;
    },
    getLeadById: async (id: string) => {
        const response = await apiClient.get(`/salespilot/leads/${id}`);
        return response.data;
    },
    updateLead: async (id: string, data: Partial<Lead>) => {
        const response = await apiClient.patch(`/salespilot/leads/${id}`, data);
        return response.data;
    },
    updateLeadStatus: async (id: string, status: LeadStatus) => {
        const response = await apiClient.patch(`/salespilot/leads/${id}/status`, { status });
        return response.data;
    },
    getTasks: async (userId: string) => {
        const response = await apiClient.get('/salespilot/dashboard/tasks', { params: { userId } });
        return response.data;
    },
    refineMessage: async (originalText: string, guidance: string): Promise<{ refined: string }> => {
        const response = await apiClient.post('/salespilot/copilot/refine', { originalText, guidance });
        return response.data;
    },
    setLeadProducts: async (id: string, products: { name: string, value: number }[]) => {
        const response = await apiClient.post(`/salespilot/leads/${id}/products`, { products });
        return response.data;
    },
    updateResponsible: async (id: string, responsibleId: string) => {
        const response = await apiClient.patch(`/salespilot/leads/${id}/responsible`, { responsibleId });
        return response.data;
    },
    generateCampaign: async (briefing: string) => {
        const response = await apiClient.post('/salespilot/copilot/campaign/generate', { briefing });
        return response.data;
    },
    chatWithDumont: async (history: string) => {
        const response = await apiClient.post('/salespilot/copilot/chat', { history });
        return response.data;
    },
    saveCampaign: async (data: { name: string, briefing?: string, targetTags?: string, steps: any[] }) => {
        const response = await apiClient.post('/salespilot/campaigns', data);
        return response.data;
    },
    getCampaigns: async () => {
        const response = await apiClient.get('/salespilot/campaigns');
        return response.data;
    },
    getSuggestedLeads: async (campaignId: string) => {
        const response = await apiClient.get(`/salespilot/campaigns/${campaignId}/suggested-leads`);
        return response.data;
    },
    getDashboardAlerts: async () => {
        const response = await apiClient.get('/salespilot/dashboard/alerts');
        return response.data;
    },
    getUsers: async (): Promise<any[]> => {
        const response = await apiClient.get('/salespilot/users');
        return response.data;
    },
    getCampaignById: async (id: string): Promise<any> => {
        const response = await apiClient.get(`/salespilot/campaigns/${id}`);
        return response.data;
    },
    // AI Intelligence Methods
    processMinute: async (text: string, userId: string) => {
        const response = await apiClient.post('/salespilot/ai/process-minute', { text }, { params: { userId } });
        return response.data;
    },
    summarizeLead: async (leadId: string): Promise<{ summary: string }> => {
        const response = await apiClient.post(`/salespilot/ai/summarize/${leadId}`);
        return response.data;
    },
    saveManualSummary: async (leadId: string, summary: string) => {
        const response = await apiClient.patch(`/salespilot/ai/summary/${leadId}`, { summary });
        return response.data;
    },
    confirmSuggestions: async (userId: string, data: { leadMatch: any, suggestedTasks: any[], minuteText: string, interactionType?: string }) => {
        const response = await apiClient.post('/salespilot/copilot/confirm-suggestions', data, { params: { userId } });
        return response.data;
    }
};
