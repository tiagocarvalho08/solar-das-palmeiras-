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

const API_URL = 'http://localhost:3000/api/notifications';

export const notificationsApi = {
    findAll: async (params?: { userId?: string, read?: boolean, limit?: number }) => {
        const response = await axios.get<Notification[]>(API_URL, { params });
        return response.data;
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
