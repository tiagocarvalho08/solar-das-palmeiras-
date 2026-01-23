
import { SetMetadata } from '@nestjs/common';

export const PERMISSIONS_KEY = 'permissions';

export type RequestMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'ALL';

export interface PermissionRequirement {
    [method: string]: string; // method ('GET', 'POST', etc.) -> permissionKey ('users:create')
}

export const RequirePermissions = (permissions: PermissionRequirement | string) => {
    // Se passar string única, aplica para 'ALL' (todos os métodos da rota, se não sobrescrito)
    // Mas a implementação mais comum aqui será o objeto.
    if (typeof permissions === 'string') {
        return SetMetadata(PERMISSIONS_KEY, { ALL: permissions });
    }
    return SetMetadata(PERMISSIONS_KEY, permissions);
};
