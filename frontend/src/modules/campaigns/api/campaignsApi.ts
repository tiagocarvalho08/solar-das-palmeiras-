import { apiClient } from '../../../core/api/apiClient';

export const CampaignStatus = {
    NEGOTIATION: 'Em negociação',
    CONTRACTED: 'Contratado',
    PREPARATION: 'Em preparação',
    IN_PROGRESS: 'Em andamento',
    AWARDS: 'Em premiação',
    FINISHED: 'Finalizado',
} as const;

export type CampaignStatus = typeof CampaignStatus[keyof typeof CampaignStatus];

export const CampaignType = {
    BILLING_GOAL: 'Quem faturar mais',
    GROUP_BILLING_GOAL: 'Meta de faturamento definida por grupo',
    GROUP_COVERAGE_GOAL: 'Meta de cobertura por grupo',
} as const;

export type CampaignType = typeof CampaignType[keyof typeof CampaignType];

export interface Campaign {
    id: string;
    name: string;
    description?: string;
    status: CampaignStatus;
    type: CampaignType;
    startDate: string;
    endDate: string;
    bravoResponsibleId: string;
    bravoResponsible?: {
        id: string;
        fullName: string;
    };
    clientUnitId: string;
    clientUnit?: {
        id: string;
        name: string;
    };
    clientResponsibleId: string;
    clientResponsible?: {
        id: string;
        fullName: string;
    };
    createdAt: string;
    updatedAt: string;
}

export interface PaginatedResponse<T> {
    data: T[];
    meta: {
        total: number;
        page: number;
        limit: number;
        lastPage: number;
    };
}

export const campaignsApi = {
    getAll: async (params?: any): Promise<PaginatedResponse<Campaign>> => {
        const response = await apiClient.get('/campaigns', { params });
        return response.data;
    },
    getById: async (id: string): Promise<Campaign> => {
        const response = await apiClient.get(`/campaigns/${id}`);
        return response.data;
    },
    create: async (data: any): Promise<Campaign> => {
        const response = await apiClient.post('/campaigns', data);
        return response.data;
    },
    update: async (id: string, data: any): Promise<Campaign> => {
        const response = await apiClient.patch(`/campaigns/${id}`, data);
        return response.data;
    },
    updateStatus: async (id: string, status: CampaignStatus): Promise<Campaign> => {
        const response = await apiClient.patch(`/campaigns/${id}/status`, { status });
        return response.data;
    },
    remove: async (id: string): Promise<void> => {
        await apiClient.delete(`/campaigns/${id}`);
    }
};
