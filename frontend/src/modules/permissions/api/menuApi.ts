import { apiClient } from '../../../core/api/apiClient';

export interface MenuItemDto {
    id?: string;
    label: string;
    path: string;
    icon: string;
    order?: number;
}

export const menuApi = {
    getGroupMenu: (groupId: string): Promise<MenuItemDto[]> =>
        apiClient.get(`/menu/groups/${groupId}`).then((res: any) => res.data),

    saveGroupMenu: (groupId: string, items: MenuItemDto[]): Promise<MenuItemDto[]> =>
        apiClient.put(`/menu/groups/${groupId}`, { items }).then((res: any) => res.data),

    getMyMenu: (): Promise<MenuItemDto[]> =>
        apiClient.get('/menu/my-menu').then((res: any) => res.data),
};
