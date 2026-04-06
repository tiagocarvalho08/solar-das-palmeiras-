import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import { ApisService } from '../../modules/modules/apis.service';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY } from './public.decorator';

import { ModuleRef } from '@nestjs/core';

@Injectable()
export class JwtAuthGuard implements CanActivate {
    private apisService: ApisService;

    constructor(
        private moduleRef: ModuleRef,
        private reflector: Reflector,
    ) { }

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const isPublicDecorator = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
            context.getHandler(),
            context.getClass(),
        ]);

        const request = context.switchToHttp().getRequest();
        const method = request.method.toUpperCase();
        const path = request.url;

        // Bypass para OPTIONS (CORS) e rotas fora do prefixo global /api
        if (method === 'OPTIONS' || !path.startsWith('/api')) {
            return true;
        }

        // Tenta carregar o usuário se houver token (para auditoria/logs)
        this.handleToken(request);

        // Se o decorador @Public() estiver presente, libera o acesso imediatamente
        if (isPublicDecorator) {
            return true;
        }

        if (!this.apisService) {
            try {
                this.apisService = this.moduleRef.get(ApisService, { strict: false });
            } catch (err) {
                console.error(`[JwtAuthGuard] Failed to resolve ApisService: ${err.message}`);
                return true;
            }
        }

        if (!this.apisService) return true;

        // Se já temos o usuário autenticado, está validado.
        if (request.user) {
            return true;
        }

        // Se não temos usuário, verificamos as regras configuradas dinamicamente no módulo
        try {
            const isPublic = await this.apisService.isPublicRoute(path, method);
            if (isPublic) {
                return true;
            }

            const isInternal = await this.apisService.isManagedInternalApi(path, method);
            if (isInternal) {
                // Rota cadastrada como interna mas sem token/usuário -> 401
                console.warn(`[JwtAuthGuard] Blocking access to internal route ${path} without authentication.`);
                throw new UnauthorizedException('Authentication required');
            }
        } catch (e) {
            if (e instanceof UnauthorizedException) throw e;
            console.error(`[JwtAuthGuard] Error checking route security: ${e.message}`);
        }

        // Se não for pública nem interna gerenciada, deixamos passar (ex: Swagger, root, etc)
        // O default para rotas /api não registradas é liberado no Guard (segurança por exceção)
        
        // Fallback de segurança para rotas do portal que alteram dados
        if (path.includes('/api/v1/portal/pages') && method !== 'GET' && !request.user) {
            console.warn(`[JwtAuthGuard] Blocking unauthorized non-GET access to portal route: ${path}`);
            throw new UnauthorizedException('Authentication required');
        }

        return true;
    }

    private handleToken(request: any) {
        const authHeader = request.headers.authorization;
        if (authHeader) {
            const token = authHeader.split(' ')[1];
            if (token) {
                try {
                    const secret = process.env.JWT_SECRET || 'supersecretkey';
                    const decoded = jwt.verify(token, secret) as any;
                    request.user = {
                        id: decoded.sub,
                        username: decoded.username,
                        ...decoded
                    };
                } catch (err) {
                    console.error('[JwtAuthGuard] JWT Verification Error:', err.message);
                }
            }
        }
    }
}
