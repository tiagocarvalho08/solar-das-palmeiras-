
import { Injectable, CanActivate, ExecutionContext, ForbiddenException, Logger } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY, PermissionRequirement } from '../decorators/require-permissions.decorator';
import { PermissionsService } from '../../modules/permissions/permissions.service';
import { AuditService } from '../../modules/audit/audit.service';

@Injectable()
export class PermissionsGuard implements CanActivate {
    private readonly logger = new Logger(PermissionsGuard.name);

    constructor(
        private reflector: Reflector,
        private permissionsService: PermissionsService,
        private auditService: AuditService
    ) { }

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const requiredPermissions = this.reflector.getAllAndOverride<PermissionRequirement>(PERMISSIONS_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);

        if (!requiredPermissions) {
            return true; // Se não tem decorator, assume público ou protegido apenas por AuthGuard
        }

        const request = context.switchToHttp().getRequest();
        const user = request.user;
        const method = request.method.toUpperCase();

        if (!user || !user.id) {
            this.logger.warn('PermissionsGuard: User not found in request. JwtAuthGuard might be missing.');
            throw new ForbiddenException('User context missing');
        }

        // Determinar qual permissão é necessária para este método
        const requiredPermissionKey = requiredPermissions[method] || requiredPermissions['ALL'];

        if (!requiredPermissionKey) {
            // Se o decorator existe mas não tem regra pra esse método, o que fazer?
            // "Deny by default" se o decorator está presente é mais seguro.
            // Mas se o cara só protegeu o POST e deixou o GET livre?
            // Se ele usou o decorator, ele explicitou intenção de proteção.
            // Se não mapeou o método, assume que não precisa de permissão ESPECÍFICA (usa AuthGuard padrão)?
            // CONTRACT: "precisamos definir se a permissão é para GET, PATCH..."
            // Vamos assumir: Se não está mapeado no decorator, está LIBERADO (desde que autenticado).
            return true;
        }

        // Buscar permissões ativas do usuário
        // Otimização: Cachear isso? 
        // Por 'UserPermission' repo.
        const userPermissions = await this.permissionsService.findActiveByUser(user.id);

        // Verificar se tem a permissão exata
        // TODO: Suportar wildcards? Ex: 'users:*'. Por enquanto, exata.
        const hasPermission = userPermissions.some(up => up.permissionId === requiredPermissionKey);

        if (!hasPermission) {
            // LOG AUDIT
            await this.auditService.registerEvent({
                operation: 'ACCESS_DENIED',
                moduleName: 'security',
                user: {
                    id: user.id || 'unknown',
                    name: user.name || user.fullName || user.username || user.email || 'Unknown',
                    email: user.email
                },
                detail: {
                    resource: request.url,
                    method: method,
                    requiredPermission: requiredPermissionKey,
                    reason: 'Missing permission'
                }
            });

            throw new ForbiddenException(`You do not have permission to access this resource. Required: ${requiredPermissionKey}`);
        }

        return true;
    }
}
