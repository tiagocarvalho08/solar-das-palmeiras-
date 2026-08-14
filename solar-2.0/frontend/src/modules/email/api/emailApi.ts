import { apiClient } from "../../../core/api/apiClient";

// Define locally as it seems consistent with usersApi pattern
export interface PaginatedResponse<T> {
    data: T[];
    meta: {
        total: number;
        page: number;
        limit: number;
        lastPage: number;
    };
}

export interface EmailTemplate {
    id: string;
    name: string;
    subject: string;
    body: string;
    language: string;
    active: boolean;
    headerId?: string;
    footerId?: string;
    header?: EmailHeader;
    footer?: EmailFooter;
    createdAt: string;
    updatedAt: string;
}

export interface EmailHeader {
    id: string;
    name: string;
    content: string;
    active: boolean;
    createdAt: string;
}

export interface EmailFooter {
    id: string;
    name: string;
    content: string;
    active: boolean;
    createdAt: string;
}

export interface EmailLog {
    id: string;
    recipient: string;
    subject: string;
    status: string;
    provider: string;
    errorMessage?: string;
    moduleOrigin?: string;
    createdAt: string;
}

export interface BlockedEmail {
    id: string;
    email: string;
    reason?: string;
    createdAt: string;
}

export const emailApi = {
    // Templates
    getTemplates: async () => {
        const response = await apiClient.get<EmailTemplate[]>('/email/templates');
        return response.data;
    },
    createTemplate: async (data: Partial<EmailTemplate>) => {
        const response = await apiClient.post<EmailTemplate>('/email/templates', data);
        return response.data;
    },
    updateTemplate: async (id: string, data: Partial<EmailTemplate>) => {
        const response = await apiClient.put<EmailTemplate>(`/email/templates/${id}`, data);
        return response.data;
    },
    deleteTemplate: async (id: string) => {
        const response = await apiClient.delete(`/email/templates/${id}`);
        return response.data;
    },

    // Headers
    getHeaders: async () => {
        const response = await apiClient.get<EmailHeader[]>('/email/headers');
        return response.data;
    },
    createHeader: async (data: Partial<EmailHeader>) => {
        const response = await apiClient.post<EmailHeader>('/email/headers', data);
        return response.data;
    },
    updateHeader: async (id: string, data: Partial<EmailHeader>) => {
        const response = await apiClient.put<EmailHeader>(`/email/headers/${id}`, data);
        return response.data;
    },
    deleteHeader: async (id: string) => {
        const response = await apiClient.delete(`/email/headers/${id}`);
        return response.data;
    },

    // Footers
    getFooters: async () => {
        const response = await apiClient.get<EmailFooter[]>('/email/footers');
        return response.data;
    },
    createFooter: async (data: Partial<EmailFooter>) => {
        const response = await apiClient.post<EmailFooter>('/email/footers', data);
        return response.data;
    },
    updateFooter: async (id: string, data: Partial<EmailFooter>) => {
        const response = await apiClient.put<EmailFooter>(`/email/footers/${id}`, data);
        return response.data;
    },
    deleteFooter: async (id: string) => {
        const response = await apiClient.delete(`/email/footers/${id}`);
        return response.data;
    },

    // Logs & Blocklist
    getLogs: async (params: any) => {
        const response = await apiClient.get<PaginatedResponse<EmailLog>>('/email/logs', { params });
        return response.data;
    },

    getBlocklist: async (params: any) => {
        const response = await apiClient.get<PaginatedResponse<BlockedEmail>>('/email/blocklist', { params });
        return response.data;
    },
    blockEmail: async (data: { email: string; reason?: string }) => {
        const response = await apiClient.post<BlockedEmail>('/email/blocklist', data);
        return response.data;
    },
    unblockEmail: async (id: string) => {
        const response = await apiClient.delete(`/email/blocklist/${id}`);
        return response.data;
    },

    // Sending
    sendEmail: async (data: { to: string; subject: string; templateKey?: string; context?: any }) => {
        const response = await apiClient.post('/email/send', data);
        return response.data;
    },

    // Unsubscribe
    checkUnsubscribeToken: async (token: string) => {
        const response = await apiClient.get<{ email: string; valid: boolean }>(`/email/unsubscribe/check?token=${token}`);
        return response.data;
    },
    confirmUnsubscribe: async (token: string) => {
        const response = await apiClient.post<BlockedEmail>('/email/unsubscribe/confirm', { token });
        return response.data;
    }
};
