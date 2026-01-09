import axios from 'axios';

export const NotificationType = {
    INFO: 'INFO',
    WARNING: 'WARNING',
    ERROR: 'ERROR',
    SUCCESS: 'SUCCESS',
} as const;

export type NotificationType = typeof NotificationType[keyof typeof NotificationType];

export interface Notification {
    id: string;
    title: string;
    message: string;
    type: NotificationType;
    read: boolean;
    createdAt: string;
}

const API_URL = '/api/v1/notifications';

export interface PaginatedResponse<T> {
    data: T[];
    meta: {
        total: number;
        page: number;
        limit: number;
        lastPage: number;
    };
}

export const notificationsApi = {
    findAll: async (userId?: string, read?: boolean, limit?: number): Promise<PaginatedResponse<Notification>> => {
        const params = new URLSearchParams();
        if (userId) params.append('userId', userId);
        if (read !== undefined) params.append('read', String(read));
        if (limit) params.append('limit', String(limit));

        const response = await fetch(`${API_URL}?${params.toString()}`);
        return response.json();
    },

    getUnreadCount: async (userId?: string) => {
        const response = await axios.get<number>(`${API_URL}/unread-count`, { params: { userId } });
        return response.data;
    },

    markAsRead: async (id: string) => {
        await axios.patch(`${API_URL}/${id}/read`);
    },

    markAllAsRead: async (userId?: string) => {
        await axios.post(`${API_URL}/mark-all-read`, { userId });
    },

    send: async (data: FormData) => {
        const response = await axios.post(`${API_URL}/send`, data, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return response.data;
    }
};
