import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';
import { Module } from './entities/module.entity';
import { ModuleRelease } from './entities/module-release.entity';
import { ModuleMenuItem } from './entities/module-menu-item.entity';
import { ModuleDependency } from './entities/module-dependency.entity';
import { ModuleMenuItemPermission } from './entities/module-menu-item-permission.entity';
import { ApisService } from './apis.service';
import { PermissionsService } from '../permissions/permissions.service';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { PaginatedResult } from '../../common/interfaces/paginated-result.interface';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class ModulesService implements OnModuleInit {
    private readonly logger = new Logger(ModulesService.name);

    constructor(
        @InjectRepository(Module)
        private readonly moduleRepository: Repository<Module>,
        @InjectRepository(ModuleRelease)
        private readonly releaseRepository: Repository<ModuleRelease>,
        @InjectRepository(ModuleMenuItem)
        private readonly menuItemRepository: Repository<ModuleMenuItem>,
        @InjectRepository(ModuleDependency)
        private readonly dependencyRepository: Repository<ModuleDependency>,
        @InjectRepository(ModuleMenuItemPermission)
        private readonly menuItemPermissionRepository: Repository<ModuleMenuItemPermission>,
        private readonly apisService: ApisService,
        private readonly permissionsService: PermissionsService,
    ) { }

    async onModuleInit() {
        await this.scanAndRegisterModules();
    }

    async findAll(paginationDto: PaginationDto = {}): Promise<PaginatedResult<Module>> {
        const { page = 1, limit = 100, q } = paginationDto;
        const queryBuilder = this.moduleRepository.createQueryBuilder('module');

        if (q) {
            queryBuilder.where('module.name ILIKE :q OR module.description ILIKE :q', { q: `%${q}%` });
        }

        queryBuilder.skip((Number(page) - 1) * Number(limit)).take(Number(limit));

        console.log('FindAll SQL:', queryBuilder.getSql());
        console.log('FindAll Parameters:', queryBuilder.getParameters());

        const [data, total] = await queryBuilder.getManyAndCount();

        return {
            data,
            meta: {
                total,
                page: Number(page),
                limit: Number(limit),
                lastPage: Math.ceil(total / limit),
            }
        };
    }

    async findOneByKey(key: string) {
        const module = await this.moduleRepository.findOne({
            where: { key },
            relations: ['releases', 'menuItems', 'menuItems.permissions', 'moduleDependencies'],
        });

        if (module && module.moduleDependencies && module.moduleDependencies.length > 0) {
            const deps: any[] = [];
            for (const d of module.moduleDependencies) {
                const depModule = await this.moduleRepository.findOne({
                    where: { id: d.dependencyModuleId },
                    select: ['id', 'key', 'name', 'version']
                });
                if (depModule) deps.push(depModule);
            }
            (module as any).dependencies = deps; // Manter compatibilidade com retorno da API se necessário
        }

        return module;
    }

    async search(paginationDto: PaginationDto): Promise<PaginatedResult<Module>> {
        const { q, page = 1, limit = 10 } = paginationDto;
        const queryBuilder = this.moduleRepository.createQueryBuilder('module')
            .leftJoinAndSelect('module.menuItems', 'menuItems');

        if (q) {
            queryBuilder.where('module.name ILIKE :query', { query: `%${q}%` })
                .orWhere('module.description ILIKE :query', { query: `%${q}%` })
                .orWhere('menuItems.title ILIKE :query', { query: `%${q}%` });
        }

        queryBuilder.skip((Number(page) - 1) * Number(limit)).take(Number(limit));

        const [data, total] = await queryBuilder.getManyAndCount();

        return {
            data,
            meta: {
                total,
                page: Number(page),
                limit: Number(limit),
                lastPage: Math.ceil(total / limit),
            }
        };
    }

    async findRecent() {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        return this.moduleRepository.createQueryBuilder('module')
            .where('module.createdAt >= :thirtyDaysAgo', { thirtyDaysAgo })
            .orderBy('module.createdAt', 'DESC')
            .getMany();
    }

    private async scanAndRegisterModules() {
        this.logger.log('Scanning for modules...');

        const srcPath = path.join(process.cwd(), 'src', 'modules');
        const distPath = path.join(process.cwd(), 'dist', 'modules');

        const modulesDir = fs.existsSync(srcPath) ? srcPath : distPath;
        this.logger.log(`Using modules directory: ${modulesDir}`);

        if (!fs.existsSync(modulesDir)) {
            this.logger.warn(`Modules directory not found at ${modulesDir}`);
            return;
        }

        const scannedKeys: string[] = [];
        const moduleJsonPaths = this.findModuleJsons(modulesDir);
        this.logger.log(`Found ${moduleJsonPaths.length} module.json files in ${modulesDir}`);
        let moduleIndex = 0;

        for (const moduleJsonPath of moduleJsonPaths) {
            const moduleDir = path.dirname(moduleJsonPath);
            try {
                const moduleDef = JSON.parse(fs.readFileSync(moduleJsonPath, 'utf8'));
                const readmePath = path.join(moduleDir, 'README.md');
                let readmeContent: string | null = null;
                if (fs.existsSync(readmePath)) {
                    readmeContent = fs.readFileSync(readmePath, 'utf8');
                }

                if (moduleDef.id && moduleDef.key) {
                    const syncDelay = 60000 + (moduleIndex * 10000);
                    await this.registerModule(moduleDef, readmeContent, syncDelay);
                    scannedKeys.push(moduleDef.key);
                    moduleIndex++;
                }
            } catch (error) {
                this.logger.error(`Failed to load module.json at ${moduleJsonPath}: ${error.message}`);
            }
        }

        await this.cleanupObsoleteModules(scannedKeys);
        this.logger.log('Module scanning complete.');
    }

    private findModuleJsons(dir: string): string[] {
        let results: string[] = [];
        const list = fs.readdirSync(dir);
        for (const file of list) {
            const filePath = path.join(dir, file);
            const stat = fs.statSync(filePath);
            if (stat && stat.isDirectory()) {
                results = results.concat(this.findModuleJsons(filePath));
            } else if (file === 'module.json') {
                results.push(filePath);
            }
        }
        return results;
    }

    private async cleanupObsoleteModules(activeKeys: string[]) {
        const allModules = await this.moduleRepository.find();
        const modulesToRemove = allModules.filter(m => !activeKeys.includes(m.key));

        if (modulesToRemove.length > 0) {
            for (const module of modulesToRemove) {
                await this.moduleRepository.remove(module);
            }
        }
    }

    private async registerModule(def: any, readmeContent: string | null = null, syncDelay: number = 15000) {
        const existing = await this.moduleRepository.findOne({
            where: { key: def.key },
            relations: ['releases', 'menuItems', 'moduleDependencies']
        });

        const moduleData = {
            id: def.id,
            key: def.key,
            name: def.name,
            version: def.version || '1.0.0',
            description: def.description,
            readme: readmeContent || undefined,
        };

        let module: Module;

        if (!existing) {
            this.logger.log(`Registering new module: ${def.name} (${def.key})`);
            module = await this.moduleRepository.save(this.moduleRepository.create(moduleData));
        } else {
            Object.assign(existing, moduleData);
            module = await this.moduleRepository.save(existing);
        }

        // Decompose and Sync Menu Items (Relacional)
        if (def.menuItems && Array.isArray(def.menuItems)) {
            await this.menuItemRepository.delete({ moduleId: module.id });
            for (const itemDef of def.menuItems) {
                const menuItem = await this.menuItemRepository.save(this.menuItemRepository.create({
                    moduleId: module.id,
                    key: itemDef.key,
                    title: itemDef.title || itemDef.label,
                    icon: itemDef.icon,
                    route: itemDef.route || itemDef.path,
                }));

                if (itemDef.permissions && typeof itemDef.permissions === 'object') {
                    for (const [method, permKey] of Object.entries(itemDef.permissions)) {
                        if (method === 'description') continue;
                        await this.menuItemPermissionRepository.save(this.menuItemPermissionRepository.create({
                            menuItemId: menuItem.id,
                            method: method.toUpperCase(),
                            permissionKey: permKey as string,
                            description: itemDef.permissions.description
                        }));
                    }
                }
            }
        }

        // Decompose and Sync Dependencies (Relacional)
        if (def.dependencies && Array.isArray(def.dependencies)) {
            await this.dependencyRepository.delete({ moduleId: module.id });
            for (const depDef of def.dependencies) {
                await this.dependencyRepository.save(this.dependencyRepository.create({
                    moduleId: module.id,
                    dependencyModuleId: depDef.id,
                    dependencyName: depDef.name
                }));
            }
        }

        // Release Notes
        if (def.releaseNotes && Array.isArray(def.releaseNotes)) {
            for (const releaseDef of def.releaseNotes) {
                const notesString = Array.isArray(releaseDef.notes) ? releaseDef.notes.join('\n') : String(releaseDef.notes);
                const existingRelease = await this.releaseRepository.findOne({
                    where: { moduleId: module.id, version: releaseDef.version }
                });

                if (!existingRelease) {
                    await this.releaseRepository.save(this.releaseRepository.create({
                        moduleId: module.id,
                        version: releaseDef.version,
                        notes: notesString
                    }));
                } else if (existingRelease.notes !== notesString) {
                    existingRelease.notes = notesString;
                    await this.releaseRepository.save(existingRelease);
                }
            }
        }

        // APIs sync call
        if (def.apis && Array.isArray(def.apis)) {
            setTimeout(() => {
                this.apisService.syncApis(module.id, def.apis).catch(err => {
                    this.logger.error(`Error syncing APIs: ${err.message}`);
                });
            }, syncDelay);
        }

        // Permissions Sync for the whole system
        const permissionsToSync: { id: string, name: string, description: string }[] = [];

        // 1. From Menu Items
        if (def.menuItems && Array.isArray(def.menuItems)) {
            def.menuItems.forEach((item: any) => {
                if (item.permissions && typeof item.permissions === 'object') {
                    if (item.permissions.ALL) {
                        permissionsToSync.push({
                            id: item.permissions.ALL,
                            name: `Acesso a ${item.title || item.label}`,
                            description: item.permissions.description || `Acesso à tela ${item.title}`
                        });
                    }
                    // Extract other methods if they have explicit permission keys
                    Object.entries(item.permissions).forEach(([method, key]) => {
                        if (['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(method.toUpperCase())) {
                            if (!permissionsToSync.find(p => p.id === key)) {
                                permissionsToSync.push({
                                    id: key as string,
                                    name: `${method.toUpperCase()} ${item.title || item.label}`,
                                    description: `Permissão ${method.toUpperCase()} para ${item.title}`
                                });
                            }
                        }
                    });
                } else if (item.permission) {
                    permissionsToSync.push({
                        id: item.permission,
                        name: `Acesso a ${item.title || item.label}`,
                        description: item.permissionDescription || `Acesso à tela ${item.title}`
                    });
                }
            });
        }

        // 2. From APIs
        if (def.apis && Array.isArray(def.apis)) {
            def.apis.forEach((api: any) => {
                const apiPerms = api.permissions;
                if (apiPerms && typeof apiPerms === 'object') {
                    if (apiPerms.ALL) {
                        if (!permissionsToSync.find(p => p.id === apiPerms.ALL)) {
                            permissionsToSync.push({ id: apiPerms.ALL, name: `Gerenciar ${api.name}`, description: apiPerms.description || `Gerenciar ${api.name}` });
                        }
                    }
                    Object.entries(apiPerms).forEach(([method, key]) => {
                        if (['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(method.toUpperCase())) {
                            if (!permissionsToSync.find(p => p.id === key)) {
                                permissionsToSync.push({ id: key as string, name: `${method.toUpperCase()} ${api.name}`, description: `Permissão ${method.toUpperCase()} para ${api.name}` });
                            }
                        }
                    });
                }
            });
        }

        // 3. From explicit permissions block
        if (def.permissions && Array.isArray(def.permissions)) {
            def.permissions.forEach((p: any) => {
                if (!permissionsToSync.find(existing => existing.id === p.id)) {
                    permissionsToSync.push(p);
                }
            });
        }

        await this.permissionsService.syncPermissions(def.key, permissionsToSync);
    }

    private compareVersions(v1: string, v2: string): number {
        if (!v1 || !v2) return 0;
        const v1Parts = v1.split('.').map(Number);
        const v2Parts = v2.split('.').map(Number);
        for (let i = 0; i < Math.max(v1Parts.length, v2Parts.length); ++i) {
            const p1 = v1Parts[i] || 0;
            const p2 = v2Parts[i] || 0;
            if (p1 > p2) return 1;
            if (p1 < p2) return -1;
        }
        return 0;
    }
}
