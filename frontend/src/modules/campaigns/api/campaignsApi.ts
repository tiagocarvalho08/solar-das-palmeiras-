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
    logoFileId?: string;
    landingPageUrl?: string;
    color1?: string;
    color2?: string;
    color3?: string;
    targetProgress: number;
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
    getVitrine: async (params?: any): Promise<PaginatedResponse<any>> => {
        const response = await apiClient.get('/campaigns/vitrine', { params });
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
    },

    // ──────── Importação de Metas ────────

    importGoals: async (campaignId: string, groupType: string, goalType: string, file: File): Promise<GoalImport> => {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('groupType', groupType);
        formData.append('goalType', goalType);
        const response = await apiClient.post(`/campaigns/${campaignId}/goals/import`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
        return response.data;
    },

    getGoalImports: async (campaignId: string, params?: any): Promise<PaginatedResponse<GoalImport>> => {
        const response = await apiClient.get(`/campaigns/${campaignId}/goals/imports`, { params });
        return response.data;
    },

    getGoalsByImport: async (campaignId: string, importId: string, params?: any): Promise<PaginatedResponse<Goal>> => {
        const response = await apiClient.get(`/campaigns/${campaignId}/goals/imports/${importId}`, { params });
        return response.data;
    },

    restoreGoalImport: async (campaignId: string, importId: string): Promise<GoalImport> => {
        const response = await apiClient.post(`/campaigns/${campaignId}/goals/imports/${importId}/restore`);
        return response.data;
    },

    getActiveRanking: async (campaignId: string): Promise<RankingData> => {
        const response = await apiClient.get(`/campaigns/${campaignId}/ranking`);
        return response.data;
    },
    getMyNumbers: async (id: string): Promise<IndividualNumber[]> => {
        const response = await apiClient.get(`/campaigns/${id}/my-numbers`);
        return response.data;
    },

    // ──────── Participantes e Confirmação ────────

    importParticipants: async (campaignId: string, file: File): Promise<{ importId: string }> => {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('campaignId', campaignId);
        const response = await apiClient.post(`/campaigns/${campaignId}/participants/import`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
        });
        return response.data;
    },

    getConfirmationData: async (token: string): Promise<ParticipantConfirmationData> => {
        const response = await apiClient.get(`/campaigns/confirm/${token}`);
        return response.data;
    },

    confirmParticipant: async (token: string, data: any): Promise<void> => {
        await apiClient.patch(`/campaigns/confirm/${token}`, data);
    },

    getParticipantsByCampaign: async (campaignId: string): Promise<Goal[]> => {
        const response = await apiClient.get(`/campaigns/${campaignId}/participants`);
        return response.data;
    },

    resendConfirmationEmail: async (campaignId: string, participantId: string): Promise<void> => {
        await apiClient.post(`/campaigns/${campaignId}/participants/resend-email/${participantId}`);
    },
};

export interface ParticipantConfirmationData {
    participantCode: string;
    participantName: string;
    email: string;
    phoneNumber?: string;
    address?: any;
    status: string;
}

// ──────── Tipos de Números Individuais ────────

export interface IndividualNumber {
    rankingPosition?: number;
    participantCode: string;
    participantName: string;
    goalType: string;
    groupName: string;
    goalValue: string;
    score: string;
    gapValue?: string;
    updatedAt: string;
}

// ──────── Tipos de Importação de Metas ────────

export interface GoalImport {
    id: string;
    campaignId: string;
    groupType: string;
    goalType: string;
    version: number;
    fileName: string;
    totalRecords: number;
    isActive: boolean;
    importedById: string;
    importedByName: string;
    createdAt: string;
    updatedAt: string;
}

export interface Goal {
    id: string;
    importId: string;
    participantCode: string;
    participantName: string;
    email?: string;
    confirmationStatus: string;
    confirmedAt?: string;
    rankingPosition?: number;
    score: string;
    groupName: string;
    gapValue?: string;
    userId?: string;
    createdAt: string;
    updatedAt: string;
    observations?: string;
    confirmationToken?: string;
}

// ──────── Ranking Ativo ────────

export interface RankingGoal {
    id: string;
    participantCode: string;
    participantName: string;
    rankingPosition?: number;
    score: string;
    groupName: string;
    gapValue?: string;
    userId?: string;
}

export interface RankingGroup {
    groupType: string;
    goalType: string;
    version: number;
    importId: string;
    totalRecords: number;
    goals: RankingGoal[];
}

export interface RankingCampaignData {
    id: string;
    name: string;
    startDate: string;
    endDate: string;
    logoFileId?: string;
    color1: string;
    color2: string;
    color3: string;
}

export interface RankingData {
    campaign: RankingCampaignData;
    groups: RankingGroup[];
    updatedAt?: string;
}
