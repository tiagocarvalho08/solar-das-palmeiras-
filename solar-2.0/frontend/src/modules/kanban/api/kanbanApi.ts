import { apiClient } from '../../../core/api/apiClient';

export interface Squad {
    id: string;
    name: string;
    objective?: string;
    membersCount?: number;
    members?: SquadMember[];
    createdAt: string;
    updatedAt: string;
}

export interface SquadMember {
    id: string;
    squadId: string;
    userId: string;
    user?: {
        id: string;
        fullName: string;
        preferredName: string;
        personalEmail: string;
    };
    createdAt: string;
    updatedAt: string;
    lastReadChatAt?: string;
}

export interface CardType {
    id: string;
    name: string;
    color: string;
    squadId: string;
    isSystemDefault?: boolean;
}

export interface Sprint {
    id: string;
    name: string;
    goal?: string;
    startDate: string;
    endDate: string;
    isActive: boolean;
    status: 'open' | 'active' | 'closed';
    squadId: string;
    createdAt: string;
    updatedAt: string;
}

export interface Lane {
    id: string;
    name: string;
    order: number;
    isBacklog: boolean;
    sprintId: string;
    sprint?: Sprint;
    createdAt: string;
    updatedAt: string;
}

export interface Card {
    id: string;
    title: string;
    description?: string;
    targetDate?: string;
    status: string;
    order: number;
    points: number;
    isCommunity: boolean;
    laneId: string;
    lane?: Lane;
    assigneeId?: string;
    assignee?: {
        id: string;
        fullName: string;
        preferredName: string;
    };
    reporterId: string;
    reporter?: {
        id: string;
        fullName: string;
    };
    typeId?: string;
    type?: CardType;
    parentId?: string;
    parent?: Card;
    createdAt: string;
    updatedAt: string;
}

export interface CardComment {
    id: string;
    content: string;
    type: 'PUBLIC' | 'INTERNAL';
    authorId: string;
    author: {
        id: string;
        fullName: string;
        preferredName: string;
    };
    cardId: string;
    createdAt: string;
    updatedAt: string;
}

export interface CreateCardDto {
    title: string;
    description?: string;
    targetDate?: string;
    status?: string;
    points?: number;
    isCommunity?: boolean;
    assigneeId?: string;
    typeId?: string;
    parentId?: string;
    order?: number;
}

export interface UpdateCardDto extends Partial<CreateCardDto> {
    laneId?: string;
}

export interface CreateCardCommentDto {
    content: string;
    type?: 'PUBLIC' | 'INTERNAL';
}

export interface CreateCardTypeDto {
    name: string;
    color: string;
    squadId: string;
}

export interface UpdateCardTypeDto {
    name?: string;
    color?: string;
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

export interface CreateSquadDto {
    name: string;
    objective?: string;
}

export interface UpdateSquadDto {
    name?: string;
    objective?: string;
}

export interface AddMemberDto {
    userId: string;
}

export interface CreateSprintDto {
    name: string;
    goal?: string;
    startDate: string;
    endDate: string;
    copyLanesFromPrevious?: boolean;
    copyLanesFromSprintId?: string;
}

export interface UpdateSprintDto {
    name?: string;
    goal?: string;
    startDate?: string;
    endDate?: string;
}

export interface CloseSprintDto {
    migrateCards?: boolean;
    targetSprintId?: string;
}

export interface CreateLaneDto {
    name: string;
    order?: number;
}

export interface UpdateLaneDto {
    name?: string;
    order?: number;
}

export interface ReorderLanesDto {
    lanes: { id: string; order: number }[];
}

export const AutomationType = {
    STATUS_CHANGE: 'STATUS_CHANGE',
    NOTIFICATION: 'NOTIFICATION',
    AI_UPDATE: 'AI_UPDATE'
} as const;

export type AutomationType = typeof AutomationType[keyof typeof AutomationType];

export interface LaneAutomation {
    id: string;
    laneId: string;
    type: AutomationType;
    config: any;
    isActive: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface CreateLaneAutomationDto {
    type: AutomationType;
    config: any;
}

export interface UpdateLaneAutomationDto {
    config?: any;

    isActive?: boolean;
}

export interface SquadMessage {
    id: string;
    content: string;
    squadId: string;
    authorId: string;
    author: {
        id: string;
        fullName: string;
        preferredName: string;
    };
    parentMessageId?: string;
    replies?: SquadMessage[];
    createdAt: string;
}

export interface ChatThreadItem {
    type: 'MESSAGE' | 'CARD';
    id: string;
    content: string; // Message content or Card Title
    createdAt: string;
    author: any;
    replies: any[];
    commentsCount?: number;
    status?: string;
    laneName?: string;
    data: any; // Original object
}

export interface SprintMetrics {
    totalPoints: number;
    donePoints: number;
    unscoredCards: number;
    averageSprintPoints: number;
    sprintStatus: string;
    burndown: {
        date: string;
        ideal: number;
        actual: number | null;
        scope: number;
    }[];
}

export const kanbanApi = {
    // Squads
    getAllSquads: async (params?: any): Promise<PaginatedResponse<Squad>> => {
        const response = await apiClient.get('/kanban/squads', { params });
        return response.data;
    },

    getSquadById: async (id: string): Promise<Squad> => {
        const response = await apiClient.get(`/kanban/squads/${id}`);
        return response.data;
    },

    createSquad: async (data: CreateSquadDto): Promise<Squad> => {
        const response = await apiClient.post('/kanban/squads', data);
        return response.data;
    },

    updateSquad: async (id: string, data: UpdateSquadDto): Promise<Squad> => {
        const response = await apiClient.patch(`/kanban/squads/${id}`, data);
        return response.data;
    },

    deleteSquad: async (id: string): Promise<void> => {
        await apiClient.delete(`/kanban/squads/${id}`);
    },

    // Members
    getSquadMembers: async (squadId: string): Promise<SquadMember[]> => {
        const response = await apiClient.get(`/kanban/squads/${squadId}/members`);
        return response.data;
    },

    addMember: async (squadId: string, data: AddMemberDto): Promise<SquadMember> => {
        const response = await apiClient.post(`/kanban/squads/${squadId}/members`, data);
        return response.data;
    },

    removeMember: async (squadId: string, userId: string): Promise<void> => {
        await apiClient.delete(`/kanban/squads/${squadId}/members/${userId}`);
    },

    // Sprints
    getSprintsBySquadId: async (squadId: string): Promise<Sprint[]> => {
        const response = await apiClient.get(`/kanban/squads/${squadId}/sprints`);
        return response.data;
    },

    getActiveSprint: async (squadId: string): Promise<Sprint | null> => {
        const response = await apiClient.get(`/kanban/squads/${squadId}/sprints/active`);
        return response.data;
    },

    getSprintById: async (id: string): Promise<Sprint> => {
        const response = await apiClient.get(`/kanban/sprints/${id}`);
        return response.data;
    },

    createSprint: async (squadId: string, data: CreateSprintDto): Promise<Sprint> => {
        const response = await apiClient.post(`/kanban/squads/${squadId}/sprints`, data);
        return response.data;
    },

    updateSprint: async (id: string, data: UpdateSprintDto): Promise<Sprint> => {
        const response = await apiClient.patch(`/kanban/sprints/${id}`, data);
        return response.data;
    },

    activateSprint: async (id: string): Promise<Sprint> => {
        const response = await apiClient.patch(`/kanban/sprints/${id}/activate`);
        return response.data;
    },

    deleteSprint: async (id: string): Promise<void> => {
        await apiClient.delete(`/kanban/sprints/${id}`);
    },

    closeSprint: async (id: string, data: CloseSprintDto): Promise<Sprint> => {
        const response = await apiClient.patch(`/kanban/sprints/${id}/close`, data);
        return response.data;
    },

    getSprintMetrics: async (id: string): Promise<SprintMetrics> => {
        const response = await apiClient.get(`/kanban/sprints/${id}/metrics`);
        return response.data;
    },

    // Lanes
    getLanesBySprintId: async (sprintId: string): Promise<Lane[]> => {
        const response = await apiClient.get(`/kanban/sprints/${sprintId}/lanes`);
        return response.data;
    },

    getLaneById: async (id: string): Promise<Lane> => {
        const response = await apiClient.get(`/kanban/lanes/${id}`);
        return response.data;
    },

    createLane: async (sprintId: string, data: CreateLaneDto): Promise<Lane> => {
        const response = await apiClient.post(`/kanban/sprints/${sprintId}/lanes`, data);
        return response.data;
    },

    updateLane: async (id: string, data: UpdateLaneDto): Promise<Lane> => {
        const response = await apiClient.patch(`/kanban/lanes/${id}`, data);
        return response.data;
    },

    deleteLane: async (id: string): Promise<void> => {
        await apiClient.delete(`/kanban/lanes/${id}`);
    },

    reorderLanes: async (sprintId: string, lanes: { id: string; order: number }[]): Promise<Lane[]> => {
        const response = await apiClient.patch(`/kanban/sprints/${sprintId}/lanes/reorder`, { lanes });
        return response.data;
    },

    // Cards
    getCardsBySquad: async (squadId: string): Promise<Card[]> => {
        const response = await apiClient.get(`/kanban/squads/${squadId}/cards`);
        return response.data;
    },

    getCardsByLane: async (laneId: string): Promise<Card[]> => {
        const response = await apiClient.get(`/kanban/lanes/${laneId}/cards`);
        return response.data;
    },

    getCardById: async (id: string): Promise<Card> => {
        const response = await apiClient.get(`/kanban/cards/${id}`);
        return response.data;
    },

    createCard: async (laneId: string, data: CreateCardDto): Promise<Card> => {
        const response = await apiClient.post(`/kanban/lanes/${laneId}/cards`, data);
        return response.data;
    },

    createCardV2: async (laneId: string, data: CreateCardDto): Promise<Card> => {
        const response = await apiClient.post(`/kanban/lanes/${laneId}/cards`, data, {
            headers: { 'x-api-version': '2' }
        });
        return response.data;
    },

    updateCard: async (id: string, data: UpdateCardDto): Promise<Card> => {
        const response = await apiClient.patch(`/kanban/cards/${id}`, data);
        return response.data;
    },

    deleteCard: async (id: string): Promise<void> => {
        await apiClient.delete(`/kanban/cards/${id}`);
    },

    // Comentários
    getCardComments: async (cardId: string): Promise<CardComment[]> => {
        const response = await apiClient.get(`/kanban/cards/${cardId}/comments`);
        return response.data;
    },

    addCardComment: async (cardId: string, data: CreateCardCommentDto): Promise<CardComment> => {
        const response = await apiClient.post(`/kanban/cards/${cardId}/comments`, data);
        return response.data;
    },
    // Automações
    getLaneAutomations: async (laneId: string): Promise<LaneAutomation[]> => {
        const response = await apiClient.get(`/kanban/lanes/${laneId}/automations`);
        return response.data;
    },

    createLaneAutomation: async (laneId: string, data: CreateLaneAutomationDto): Promise<LaneAutomation> => {
        const response = await apiClient.post(`/kanban/lanes/${laneId}/automations`, data);
        return response.data;
    },

    updateLaneAutomation: async (id: string, data: UpdateLaneAutomationDto): Promise<LaneAutomation> => {
        const response = await apiClient.patch(`/kanban/automations/${id}`, data);
        return response.data;
    },

    deleteLaneAutomation: async (id: string): Promise<void> => {
        await apiClient.delete(`/kanban/automations/${id}`);
    },


    // Chat
    getSquadChat: async (squadId: string, sprintId?: string): Promise<ChatThreadItem[]> => {
        const response = await apiClient.get(`/kanban/squads/${squadId}/chat`, { params: { sprintId } });
        return response.data;
    },

    createSquadMessage: async (squadId: string, data: { content: string, parentMessageId?: string, sprintId?: string }): Promise<SquadMessage> => {
        const response = await apiClient.post(`/kanban/squads/${squadId}/chat`, { ...data, squadId });
        return response.data;
    },
    markChatRead: async (squadId: string): Promise<void> => {
        await apiClient.post(`/kanban/squads/${squadId}/chat/read`);
    },



    // Card Types
    getCardTypesBySquad: async (squadId: string): Promise<CardType[]> => {
        const response = await apiClient.get(`/kanban/card-types/squad/${squadId}`);
        return response.data;
    },

    createCardType: async (data: CreateCardTypeDto): Promise<CardType> => {
        const response = await apiClient.post('/kanban/card-types', data);
        return response.data;
    },

    updateCardType: async (id: string, data: UpdateCardTypeDto): Promise<CardType> => {
        const response = await apiClient.patch(`/kanban/card-types/${id}`, data);
        return response.data;
    },

    deleteCardType: async (id: string): Promise<void> => {
        await apiClient.delete(`/kanban/card-types/${id}`);
    },

    moveCardsToSprint: async (targetSprintId: string, cardIds: string[]): Promise<void> => {
        await apiClient.post(`/kanban/sprints/${targetSprintId}/move-cards`, { cardIds });
    },
};

