import axios from 'axios';

const API_URL = '/api/v1/users';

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
        const response = await axios.get(API_URL, { params });
        return response.data;
    },
    getById: async (id: string) => {
        const response = await axios.get(`${API_URL}/${id}`);
        return response.data;
    },
    create: async (data: any) => {
        const response = await axios.post(API_URL, data);
        return response.data;
    },
    update: async (id: string, data: any) => {
        const response = await axios.put(`${API_URL}/${id}`, data);
        return response.data;
    },
    updateStatus: async (id: string, status: UserStatus) => {
        const response = await axios.patch(`${API_URL}/${id}/status`, { status });
        return response.data;
    }
};
