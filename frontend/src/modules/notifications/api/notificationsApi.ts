import axios from 'axios';

export const NotificationType = {
    INFO: 'INFO',
    WARNING: 'WARNING',
    ERROR: 'ERROR',
    SUCCESS: 'SUCCESS',
} as const;

export type NotificationType = typeof NotificationType[keyof typeof NotificationType];

const API_URL = '/api/v1/notifications';

const api = axios.create({
    baseURL: API_URL,
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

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

        const response = await api.get<PaginatedResponse<Notification>>('/', { params });
        return response.data;
    },

    getUnreadCount: async (userId?: string) => {
        const response = await api.get<number>(`/unread-count`, { params: { userId } });
        return response.data;
    },

    markAsRead: async (id: string) => {
        await api.patch(`/${id}/read`);
    },

    markAllAsRead: async (userId?: string) => {
        await api.post(`/mark-all-read`, { userId });
    },

    send: async (data: FormData) => {
        const response = await api.post(`/send`, data, {
            headers: {
                'Content-Type': 'multipart/form-data',
            },
        });
        return response.data;
    }
};
