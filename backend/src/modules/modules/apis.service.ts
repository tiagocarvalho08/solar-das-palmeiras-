import { Injectable, Logger, NotFoundException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike, DataSource } from 'typeorm';
import { ModuleApi, ApiStatus, ApiType } from './entities/module-api.entity';
import { ModuleApiEndpoint } from './entities/module-api-endpoint.entity';
import { ModuleApiParameter } from './entities/module-api-parameter.entity';
import { ModuleApiHeader } from './entities/module-api-header.entity';
import { ModuleApiResponse } from './entities/module-api-response.entity';
import { ModuleApiPermission } from './entities/module-api-permission.entity';
import { AuditService } from '../audit/audit.service';
import SwaggerParser from '@apidevtools/swagger-parser';
import { ConfigurationService } from '../configuration/configuration.service';
import { OnModuleInit } from '@nestjs/common';

@Injectable()
export class ApisService implements OnModuleInit {
    private readonly logger = new Logger(ApisService.name);

    constructor(
        @InjectRepository(ModuleApi)
        private readonly apiRepository: Repository<ModuleApi>,
        @InjectRepository(ModuleApiEndpoint)
        private readonly endpointRepository: Repository<ModuleApiEndpoint>,
        @InjectRepository(ModuleApiPermission)
        private readonly permissionRepository: Repository<ModuleApiPermission>,
        private readonly auditService: AuditService,
        private readonly dataSource: DataSource,
        private readonly configService: ConfigurationService,
    ) { }

    onModuleInit() {
        this.configService.registerModule({
            key: 'apis',
            labelI18nKey: 'apis:portal.title',
            icon: 'Globe',
            category: 'Integrações',
            items: [
                {
                    key: 'allowedApiTestEnvironments',
                    labelI18nKey: 'apis:config.allowedEnvironments',
                    descriptionI18nKey: 'apis:config.allowedEnvironmentsDesc',
                    type: 'multiselect',
                    defaultValue: 'dev,interna',
                    options: ['dev', 'test', 'interna', 'prod'],
                    scope: 'GLOBAL'
                }
            ]
        });
    }

    async findAll() {
        return this.apiRepository.find({
            relations: ['module', 'endpoints'],
            order: { name: 'ASC' }
        });
    }

    async findOne(id: string) {
        const api = await this.apiRepository.findOne({
            where: { id },
            relations: [
                'module',
                'endpoints',
                'endpoints.parameters',
                'endpoints.headers',
                'endpoints.responses'
            ]
        });

        if (!api) throw new NotFoundException('API não encontrada');
        return api;
    }

    async search(query: string) {
        if (!query || query.trim() === '') {
            return this.findAll();
        }

        // Clean query: trim and remove duplicate spaces
        const cleanQuery = query.trim().replace(/\s+/g, ' ');
        const searchPattern = `%${cleanQuery}%`;

        // Search in almost all attributes as requested
        // Using QueryBuilder for complex OR conditions across multiple tables
        const qb = this.apiRepository.createQueryBuilder('api')
            .leftJoinAndSelect('api.module', 'module')
            .leftJoinAndSelect('api.endpoints', 'endpoint')
            .leftJoinAndSelect('endpoint.parameters', 'parameter')
            .leftJoinAndSelect('endpoint.headers', 'header')
            .leftJoinAndSelect('endpoint.responses', 'response');

        qb.where(
            "(api.name ILIKE :q OR " +
            "api.description ILIKE :q OR " +
            "api.system ILIKE :q OR " +
            "api.business_domain ILIKE :q OR " +
            "api.type::text ILIKE :q OR " +
            "api.environment::text ILIKE :q OR " +
            "api.base_url ILIKE :q OR " +
            "api.version ILIKE :q OR " +
            "api.status::text ILIKE :q OR " +
            "endpoint.path ILIKE :q OR " +
            "endpoint.description ILIKE :q OR " +
            "endpoint.request_payload_schema ILIKE :q OR " +
            "endpoint.request_example ILIKE :q OR " +
            "parameter.name ILIKE :q OR " +
            "parameter.description ILIKE :q OR " +
            "header.name ILIKE :q OR " +
            "header.description ILIKE :q OR " +
            "response.description ILIKE :q OR " +
            "response.body_example ILIKE :q)",
            { q: searchPattern }
        );

        return qb.getMany();
    }

    async syncApis(moduleId: string, apisDef: any[]) {
        this.logger.log(`Sincronizando APIs para o módulo ${moduleId}...`);

        await this.dataSource.transaction(async (manager) => {
            // 1. Fetch existing APIs for this module
            const existingApis = await manager.find(ModuleApi, { where: { moduleId } });

            // 2. Identify APIs to remove (those not in the new definition)
            const newApiNames = apisDef.map(def => def.name);
            const apisToRemove = existingApis.filter(api => !newApiNames.includes(api.name));

            if (apisToRemove.length > 0) {
                this.logger.log(`Removendo ${apisToRemove.length} APIs obsoletas do módulo ${moduleId}...`);
                await manager.remove(apisToRemove);
            }

            // 3. Sync defined APIs
            for (const def of apisDef) {
                let api = await manager.findOne(ModuleApi, { where: { moduleId, name: def.name } });

                if (!api) {
                    api = manager.create(ModuleApi, {
                        moduleId,
                        name: def.name,
                        description: def.description,
                        system: def.system,
                        businessDomain: def.businessDomain,
                        type: def.type,
                        environment: def.environment,
                        baseUrl: def.baseUrl,
                        swaggerUrl: def.swaggerUrl,
                        version: def.version,
                        status: def.status,
                        contextPath: def.contextPath,
                    });
                } else {
                    api.description = def.description;
                    api.system = def.system;
                    api.businessDomain = def.businessDomain;
                    api.type = def.type;
                    api.environment = def.environment;
                    api.baseUrl = def.baseUrl;
                    api.swaggerUrl = def.swaggerUrl;
                    api.version = def.version;
                    api.status = def.status;
                    api.contextPath = def.contextPath;
                }

                const savedApi = await manager.save(api);

                // Sync API Permissions
                // Remove existing permissions for this specific API to avoid duplicates/stale data
                await manager.delete(ModuleApiPermission, { apiId: savedApi.id });

                if (def.permissions && typeof def.permissions === 'object') {
                    // New format: permissions object with HTTP methods
                    for (const [method, permKey] of Object.entries(def.permissions)) {
                        if (method === 'description') continue;

                        await manager.save(manager.create(ModuleApiPermission, {
                            apiId: savedApi.id,
                            method: method.toUpperCase(),
                            permissionKey: permKey as string
                        }));
                    }
                } else if (def.permission && typeof def.permission === 'string') {
                    // Legacy format: single permission string -> fallback to ALL
                    this.logger.warn(`API "${def.name}" uses legacy 'permission' format. Please migrate to 'permissions' object.`);
                    await manager.save(manager.create(ModuleApiPermission, {
                        apiId: savedApi.id,
                        method: 'ALL',
                        permissionKey: def.permission
                    }));
                }

                let endpointsToSync = def.endpoints || [];

                // Se houver swaggerUrl, importar endpoints do Swagger
                if (def.swaggerUrl) {
                    try {
                        this.logger.log(`Importando endpoints de ${def.swaggerUrl} com filtro: ${def.contextPath || 'Nenhum'}...`);
                        const swaggerEndpoints = await this.parseOpenApi(def.swaggerUrl);

                        // Filter endpoints by contextPath if provided
                        const filteredEndpoints = def.contextPath
                            ? swaggerEndpoints.filter(e => e.path.startsWith(def.contextPath))
                            : swaggerEndpoints;

                        endpointsToSync = [...endpointsToSync, ...filteredEndpoints];
                    } catch (error) {
                        this.logger.error(`Erro ao importar Swagger de ${def.swaggerUrl}: ${error.message}`);
                    }
                }

                if (endpointsToSync.length > 0) {
                    // Limpar e recriar endpoints (abordagem simples para sincronização)
                    const existingEndpoints = await manager.find(ModuleApiEndpoint, { where: { apiId: savedApi.id } });
                    await manager.remove(existingEndpoints);

                    for (const endDef of endpointsToSync) {
                        const endpoint = manager.create(ModuleApiEndpoint, {
                            apiId: savedApi.id,
                            method: endDef.method,
                            path: endDef.path,
                            description: endDef.description,
                            requestPayloadSchema: endDef.requestPayloadSchema,
                            requestExample: endDef.requestExample,
                        });

                        const savedEndpoint = await manager.save(endpoint);

                        // Parâmetros
                        if (endDef.parameters && Array.isArray(endDef.parameters)) {
                            for (const pDef of endDef.parameters) {
                                await manager.save(manager.create(ModuleApiParameter, {
                                    endpointId: savedEndpoint.id,
                                    name: pDef.name,
                                    source: pDef.source,
                                    description: pDef.description,
                                    required: pDef.required,
                                    example: pDef.example,
                                }));
                            }
                        }

                        // Headers
                        if (endDef.headers && Array.isArray(endDef.headers)) {
                            for (const hDef of endDef.headers) {
                                await manager.save(manager.create(ModuleApiHeader, {
                                    endpointId: savedEndpoint.id,
                                    name: hDef.name,
                                    source: hDef.source,
                                    description: hDef.description,
                                    required: hDef.required,
                                    example: hDef.example,
                                }));
                            }
                        }

                        // Respostas
                        if (endDef.responses && Array.isArray(endDef.responses)) {
                            for (const rDef of endDef.responses) {
                                await manager.save(manager.create(ModuleApiResponse, {
                                    endpointId: savedEndpoint.id,
                                    statusCode: rDef.statusCode,
                                    description: rDef.description,
                                    bodyExample: rDef.bodyExample,
                                }));
                            }
                        }
                    }
                }
            }
        });
    }

    private async parseOpenApi(url: string, retries = 5): Promise<any[]> {
        let lastError: Error | null = null;

        for (let i = 0; i < retries; i++) {
            try {
                this.logger.log(`Tentativa ${i + 1} de baixar especificação de ${url}...`);
                const response = await fetch(url);
                if (!response.ok) {
                    throw new Error(`HTTP ${response.status}: ${response.statusText}`);
                }
                const specJson = await response.json();
                const apiSpec = await SwaggerParser.dereference(specJson as any);
                const endpoints: any[] = [];

                if (apiSpec.paths) {
                    for (const [path, methods] of Object.entries(apiSpec.paths)) {
                        for (const [method, operation] of Object.entries(methods as any)) {
                            if (['get', 'post', 'put', 'delete', 'patch'].includes(method.toLowerCase())) {
                                const op = operation as any;
                                const endpoint: any = {
                                    method: method.toUpperCase(),
                                    path,
                                    description: op.summary || op.description || '',
                                    parameters: [],
                                    headers: [],
                                    responses: []
                                };

                                // Parâmetros & Headers
                                if (op.parameters) {
                                    for (const p of op.parameters) {
                                        if (p.in === 'header') {
                                            endpoint.headers.push({
                                                name: p.name,
                                                source: 'request',
                                                description: p.description || '',
                                                required: p.required || false,
                                                example: p.example || ''
                                            });
                                        } else {
                                            endpoint.parameters.push({
                                                name: p.name,
                                                source: p.in || 'query',
                                                description: p.description || '',
                                                required: p.required || false,
                                                example: p.example || ''
                                            });
                                        }
                                    }
                                }

                                // Respostas
                                if (op.responses) {
                                    for (const [code, res] of Object.entries(op.responses)) {
                                        const response = res as any;
                                        endpoint.responses.push({
                                            statusCode: parseInt(code) || 200,
                                            description: response.description || '',
                                            bodyExample: response.content ? JSON.stringify(response.content['application/json']?.example || {}) : ''
                                        });
                                    }
                                }

                                // Payload Schema Example (Simplified)
                                if (op.requestBody) {
                                    const body = op.requestBody as any;
                                    const content = body.content['application/json'];
                                    if (content) {
                                        endpoint.requestPayloadSchema = this.safeStringify(content.schema || {});
                                        endpoint.requestExample = this.safeStringify(content.example || {});
                                    }
                                }

                                endpoints.push(endpoint);
                            }
                        }
                    }
                }

                return endpoints;
            } catch (error) {
                lastError = error;
                this.logger.warn(`Tentativa ${i + 1} de importar Swagger de ${url} falhou: ${error.message}`);
                // Wait 10 seconds before next retry to allow server to start
                await new Promise(resolve => setTimeout(resolve, 10000));
            }
        }

        throw lastError || new Error(`Falha ao importar Swagger de ${url} após ${retries} tentativas.`);
    }

    private safeStringify(obj: any): string {
        const cache = new Set();
        return JSON.stringify(obj, (key, value) => {
            if (typeof value === 'object' && value !== null) {
                if (cache.has(value)) {
                    // Circular reference found
                    return '[Circular]';
                }
                cache.add(value);
            }
            return value;
        }, 2);
    }

    async execute(apiId: string, endpointId: string, payload: { parameters: any, headers: any, body: any }) {
        const api = await this.apiRepository.findOne({ where: { id: apiId } });
        if (!api) throw new NotFoundException('API não encontrada');

        const endpoint = await this.endpointRepository.findOne({ where: { id: endpointId } });
        if (!endpoint) throw new NotFoundException('Endpoint não encontrado');

        // Check if API is active
        if (api.status !== ApiStatus.ACTIVE) {
            // Register attempt in audit for disabled API
            await this.auditService.registerEvent({
                operation: 'API_EXECUTION_ATTEMPT_BLOCKED',
                moduleName: 'apis',
                detail: { apiId, endpointId, payload }
            });
            throw new ForbiddenException('Esta API está desativada e não pode ser executada.');
        }

        // Build URL
        let baseUrl = api.baseUrl.replace(/\/$/, '');
        let path = endpoint.path;

        console.error(`[DEBUG] Constructing URL - Base: ${baseUrl}, Path: ${path}`);

        // Deduplicate common prefix (e.g., /api) if path starts with baseUrl's path segment
        try {
            const baseUrlPath = new URL(baseUrl).pathname.replace(/\/$/, '');
            console.error(`[DEBUG] Base URL Path: ${baseUrlPath}`);

            if (baseUrlPath && baseUrlPath !== '/' && path.startsWith(baseUrlPath)) {
                const newPath = path.substring(baseUrlPath.length);
                if (newPath.startsWith('/') || newPath === '') {
                    console.error(`[DEBUG] Deduplicating path prefix: ${baseUrlPath}`);
                    path = newPath;
                }
            }
        } catch (e) {
            console.error(`[DEBUG] URL construction error: ${e.message}`);
        }

        // Fallback: Explicitly check for double /api if validation failed or didn't catch it
        if (baseUrl.endsWith('/api') && path.startsWith('/api/')) {
            console.error(`[DEBUG] Force deduplicating /api prefix`);
            path = path.substring(4);
        }

        let url = `${baseUrl}${path}`;
        console.error(`[DEBUG] Final URL: ${url}`);

        // Replace path params
        if (payload.parameters) {
            for (const [key, value] of Object.entries(payload.parameters)) {
                url = url.replace(`{${key}}`, String(value));
            }
        }

        // Add query params
        const qp = new URLSearchParams();
        if (payload.parameters) {
            for (const [key, value] of Object.entries(payload.parameters)) {
                if (!endpoint.path.includes(`{${key}}`)) {
                    qp.append(key, String(value));
                }
            }
        }
        const finalUrl = qp.toString() ? `${url}?${qp.toString()}` : url;

        // Execute request via proxy using native fetch
        try {
            const startTime = Date.now();
            const response = await fetch(finalUrl, {
                method: endpoint.method,
                headers: payload.headers,
                body: ['GET', 'HEAD'].includes(endpoint.method.toUpperCase()) ? undefined : JSON.stringify(payload.body),
            });
            const duration = Date.now() - startTime;
            const data = await response.json().catch(() => null);

            // Audit successful (or at least attempted) execution
            await this.auditService.registerEvent({
                operation: 'API_EXECUTION',
                moduleName: 'apis',
                detail: {
                    apiId,
                    endpointId,
                    statusCode: response.status,
                    durationMs: duration
                }
            });

            const headers: Record<string, string> = {};
            response.headers.forEach((v, k) => headers[k] = v);

            return {
                status: response.status,
                headers,
                data,
                duration
            };
        } catch (error) {
            this.logger.error(`Failed to execute API proxy: ${error.message}`);
            return {
                status: 500,
                error: 'Internal Proxy Error',
                message: error.message
            };
        }
    }

    async getPermissionForRoute(path: string, method: string): Promise<string | null> {
        const normalizedPath = this.normalizePath(path);
        const matches = await this.getApisMatchingPath(normalizedPath);

        if (matches.length > 0) {
            const api = matches[0];
            // Se a API for pública, não exige permissão dinâmica
            if (api.type === ApiType.PUBLIC) {
                return null;
            }

            const methodUpper = method.toUpperCase();
            const permission = api.apiPermissions.find(p => p.method === methodUpper) ||
                api.apiPermissions.find(p => p.method === 'ALL');

            // 'none' keyword means no permission required for this method
            if (permission && permission.permissionKey.toLowerCase() === 'none') {
                return null;
            }

            return permission ? permission.permissionKey : null;
        }

        return null;
    }

    private async getApisMatchingPath(normalizedPath: string): Promise<ModuleApi[]> {
        // Buscar todas as APIs ativas
        const apis = await this.apiRepository.find({
            relations: ['apiPermissions'],
            where: { status: ApiStatus.ACTIVE }
        });

        // Ordenar por especificidade de contextPath (maior primeiro)
        return apis
            .filter(api => api.contextPath)
            .map(api => ({ api, apiPath: this.normalizePath(api.contextPath) }))
            .filter(m => normalizedPath.startsWith(m.apiPath))
            .sort((a, b) => b.apiPath.length - a.apiPath.length)
            .map(m => m.api);
    }

    async isPublicRoute(path: string, method: string): Promise<boolean> {
        const normalizedPath = this.normalizePath(path);
        const matches = await this.getApisMatchingPath(normalizedPath);

        for (const api of matches) {
            // Se a API inteira é pública
            if (api.type === ApiType.PUBLIC) return true;

            // Se o método específico é público ('none')
            const methodUpper = method.toUpperCase();
            const permission = api.apiPermissions.find(p => p.method === methodUpper) ||
                api.apiPermissions.find(p => p.method === 'ALL');

            if (permission && permission.permissionKey.toLowerCase() === 'none') {
                return true;
            }
        }
        return false;
    }

    async isManagedInternalApi(path: string, method: string): Promise<boolean> {
        const normalizedPath = this.normalizePath(path);
        const matches = await this.getApisMatchingPath(normalizedPath);

        for (const api of matches) {
            if (api.type === ApiType.INTERNAL) return true;
        }
        return false;
    }

    private normalizePath(path: string): string {
        let normalized = path.split('?')[0];
        // Remove trailing slash
        if (normalized.endsWith('/') && normalized.length > 1) {
            normalized = normalized.slice(0, -1);
        }
        // Always ensure it starts with /
        if (!normalized.startsWith('/')) {
            normalized = '/' + normalized;
        }
        // Common prefix removal to match database contextPaths
        // If the path starts with /api/v1, we keep it as provided in module.json
        // but if it comes from request as /api/v1/..., and DB has /api/v1/..., 
        // we should keep it. 
        // The issue was substring(4) removing /api but leaving /v1/...
        return normalized;
    }
}
