import { apiClient } from '../../../core/api/apiClient';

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
        const params: any = {};
        if (userId) params.userId = userId;
        if (read !== undefined) params.read = read;
        if (limit) params.limit = limit;

        const response = await apiClient.get<PaginatedResponse<Notification>>('/notifications', { params });
        return response.data;
    },

    getUnreadCount: async (userId?: string) => {
        const response = await apiClient.get<number>(`/notifications/unread-count`, { params: { userId } });
        return response.data;
    },

    markAsRead: async (id: string) => {
        await apiClient.patch(`/notifications/${id}/read`);
    },

    markAllAsRead: async (userId?: string) => {
        await apiClient.post(`/notifications/mark-all-read`, { userId });
    },

    send: async (data: FormData) => {
        const response = await apiClient.post(`/notifications/send`, data, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return response.data;
    }
};
