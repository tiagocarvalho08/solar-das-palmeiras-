import { Injectable, CanActivate, ExecutionContext, ForbiddenException, Logger, UnauthorizedException } from '@nestjs/common';
import { Reflector, ModuleRef } from '@nestjs/core';
import { PERMISSIONS_KEY, PermissionRequirement } from '../decorators/require-permissions.decorator';
import { PermissionsService } from '../../modules/permissions/permissions.service';
import { AuditService } from '../../modules/audit/audit.service';
import { ApisService } from '../../modules/modules/apis.service';
import { IS_PUBLIC_KEY } from '../../modules/auth/public.decorator';

@Injectable()
export class PermissionsGuard implements CanActivate {
    private readonly logger = new Logger(PermissionsGuard.name);

    constructor(
        private reflector: Reflector,
        private permissionsService: PermissionsService,
        private auditService: AuditService,
        private moduleRef: ModuleRef
    ) { }

    private apisService: ApisService;

    async canActivate(context: ExecutionContext): Promise<boolean> {
        // 1. Verificar se a rota é marcada com @Public()
        const isPublicDecorator = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);

        if (isPublicDecorator) {
            return true;
        }

        if (!this.apisService) {
            try {
                this.apisService = this.moduleRef.get(ApisService, { strict: false });
            } catch (err) {
                this.logger.error(`Failed to resolve ApisService: ${err.message}`);
                return true; // Bypass em falha crítica de injeção
            }
        }
        if (!this.apisService) return true;
        const request = context.switchToHttp().getRequest();
        const method = request.method.toUpperCase();
        const path = request.url;

        // Bypass para OPTIONS (CORS) e rotas fora do prefixo global /api
        if (method === 'OPTIONS' || !path.startsWith('/api')) {
            return true;
        }

        // Se usuário estiver autenticado, carrega suas permissões (mesmo para rotas públicas)
        if (request.user) {
            try {
                // Bypass para Super Admin
                if (request.user.username === 'admin') {
                    request.user.permissions = ['ALL', 'PORTAL_PAGE_EDIT']; // Admin tem tudo
                } else {
                    const userPermissions = await this.permissionsService.findActiveByUser(request.user.id);
                    request.user.permissions = userPermissions.map(up => up.permissionId);
                }
            } catch (e) {
                this.logger.warn(`Failed to load permissions for user ${request.user.id}: ${e.message}`);
            }
        }

        // Bypass para rotas públicas (Login, etc) - MAS agora com permissions carregadas se user existir
        const isPublic = await this.apisService.isPublicRoute(path, method);
        if (isPublic) {
            return true;
        }

        let requiredPermissionKey: string | null = null;

        const decoratorPermissions = this.reflector.getAllAndOverride<PermissionRequirement>(PERMISSIONS_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);

        if (decoratorPermissions) {
            requiredPermissionKey = decoratorPermissions[method] || decoratorPermissions['ALL'];
        }

        // Se não tem via decorator, tenta via banco de dados (Global Mapping)
        if (!requiredPermissionKey) {
            try {
                requiredPermissionKey = await this.apisService.getPermissionForRoute(path, method);
            } catch (error) {
                this.logger.error(`Error fetching dynamic permission: ${error.message}`);
            }
        }

        if (!requiredPermissionKey) {
            return true;
        }

        const user = request.user;
        if (!user) {
            throw new UnauthorizedException('Authentication required');
        }

        // Bypass para Super Admin - Priority check
        if (user.username === 'admin') {
            return true;
        }

        // Buscar permissões ativas do usuário
        const userPermissions = await this.permissionsService.findActiveByUser(user.id);

        // Attach permissions to request for Controllers usage
        if (request.user) {
            request.user.permissions = userPermissions.map(up => up.permissionId);
        }

        // Verificar se tem a permissão exata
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
