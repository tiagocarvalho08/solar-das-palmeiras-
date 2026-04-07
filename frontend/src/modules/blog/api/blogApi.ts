import { apiClient } from '../../../core/api/apiClient';

export interface BlogPost {
    id: string;
    title: string;
    slug: string;
    content: string;
    summary?: string;
    views: number;
    isActive: boolean;
    publishedAt: string;
    authorId: string;
    deletedAt?: string;
    createdAt: string;
    updatedAt: string;
    author?: {
        id: string;
        fullName: string;
    };
}

export const blogApi = {
    // Públicos
    getPosts: () => apiClient.get<BlogPost[]>('/blog'),
    getPostBySlug: (slug: string) => apiClient.get<BlogPost>(`/blog/${slug}`),

    // Admins
    getAdminPosts: () => apiClient.get<BlogPost[]>('/blog/admin/list'),
    getDeletedPosts: () => apiClient.get<BlogPost[]>('/blog/admin/deleted'),
    getAdminPost: (id: string) => apiClient.get<BlogPost>(`/blog/admin/${id}`),
    createPost: (data: Partial<BlogPost>) => apiClient.post<BlogPost>('/blog', data),
    updatePost: (id: string, data: Partial<BlogPost>) => apiClient.put<BlogPost>(`/blog/${id}`, data),
    deletePost: (id: string) => apiClient.delete(`/blog/${id}`),
    restorePost: (id: string) => apiClient.post(`/blog/${id}/restore`)
};
