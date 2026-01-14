import axios from 'axios';

const api = axios.create({
    baseURL: '/api/v1/users',
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export const UserStatus = {
    ACTIVE: 'ACTIVE',
    INACTIVE: 'INACTIVE',
    INVITED: 'INVITED',
} as const;

export type UserStatus = typeof UserStatus[keyof typeof UserStatus];

export interface User {
    id: string;
    fullName: string;
    preferredName: string;
    personalEmail: string;
    primaryPhone: string;
    corporateEmail?: string;
    secondaryPhone?: string;
    documentId?: string;
    dateOfBirth?: string;
    locale?: string;
    timezone?: string;
    username: string;
    forcePasswordReset: boolean;
    allowProfileVisibility: boolean;
    allowEmailNotifications: boolean;
    allowMarketingEmails: boolean;
    organizationalUnitId: string;
    employeeCode?: string;
    jobTitle?: string;
    managerUserId?: string;
    status: UserStatus;

    socialLinks: { id?: string; network: string; url: string }[];
    bio?: string;
    headline?: string;
    createdAt?: string;
    updatedAt?: string;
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

export const usersApi = {
    getAll: async (params?: any): Promise<PaginatedResponse<User>> => {
        const response = await api.get('/', { params });
        return response.data;
    },
    getById: async (id: string) => {
        const response = await api.get(`/${id}`);
        return response.data;
    },
    create: async (data: any) => {
        const response = await api.post('/', data);
        return response.data;
    },
    update: async (id: string, data: any) => {
        const response = await api.put(`/${id}`, data);
        return response.data;
    },
    updateStatus: async (id: string, status: UserStatus) => {
        const response = await api.patch(`/${id}/status`, { status });
        return response.data;
    },
    getSubordinates: async (params?: any) => {
        const response = await api.get(`/subordinates`, { params });
        return response.data;
    }
};
