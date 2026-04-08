import { apiClient } from '../../../core/api/apiClient';

export interface BlogPost {
    id: string;
    title: string;
    slug: string;
    content: string;
    summary?: string;
    coverImage?: string;
    isFeatured: boolean;
    views: number;
    isActive: boolean;
    publishedAt: string;
    displayDate?: string;
    authorId: string;
    menuItem?: string;
    deletedAt?: string;
    createdAt: string;
    updatedAt: string;
    author?: {
        id: string;
        fullName: string;
    };
}

export interface BlogSetting {
    id: string;
    title: string;
    subtitle?: string;
    footerText?: string;
    layout: string;
    h1Size: string;
    h1Font: string;
    h1Color: string;
    h2Size: string;
    h2Font: string;
    h2Color: string;
    h3Size: string;
    h3Font: string;
    h3Color: string;
    textFont: string;
    textSize: string;
    textColor: string;
    bgColor: string;
    heroBgColor: string;
    footerBgColor: string;
    menuBgColor: string;
}

export interface BlogQueryParams {
    search?: string;
    category?: string;
    limit?: number;
}

export const blogApi = {
    // Públicos
    getPosts: (params?: BlogQueryParams) => apiClient.get<BlogPost[]>('/blog', { params }),
    getPostBySlug: (slug: string) => apiClient.get<BlogPost>(`/blog/${slug}`),
    getSettings: () => apiClient.get<BlogSetting>('/blog/settings'),

    // Admins
    getAdminPosts: () => apiClient.get<BlogPost[]>('/blog/admin/list'),
    getDeletedPosts: () => apiClient.get<BlogPost[]>('/blog/admin/deleted'),
    getAdminPost: (id: string) => apiClient.get<BlogPost>(`/blog/admin/${id}`),
    createPost: (data: Partial<BlogPost>) => apiClient.post<BlogPost>('/blog', data),
    updatePost: (id: string, data: Partial<BlogPost>) => apiClient.put<BlogPost>(`/blog/${id}`, data),
    deletePost: (id: string) => apiClient.delete(`/blog/${id}`),
    restorePost: (id: string) => apiClient.post(`/blog/${id}/restore`),
    toggleFeatured: (id: string) => apiClient.post(`/blog/${id}/featured`),
    updateSettings: (data: Partial<BlogSetting>) => apiClient.put<BlogSetting>('/blog/settings', data),
};
