import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';
import { Module } from './entities/module.entity';
import { ModuleRelease } from './entities/module-release.entity';
import { ApisService } from './apis.service';
import { PermissionsService } from '../permissions/permissions.service'; // Added import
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
        private readonly apisService: ApisService,
        private readonly permissionsService: PermissionsService, // Added injection
    ) { }

    async onModuleInit() {
        await this.scanAndRegisterModules();
    }

    async findAll(paginationDto: PaginationDto = {}): Promise<PaginatedResult<Module>> {
        const { page = 1, limit = 100, q } = paginationDto; // Default limit high for modules if used in dropdowns, or standard 20
        const queryBuilder = this.moduleRepository.createQueryBuilder('module');

        if (q) {
            queryBuilder.where('module.name ILIKE :q OR module.description ILIKE :q', { q: `%${q}%` });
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

    async findOneByKey(key: string) {
        const module = await this.moduleRepository.findOne({
            where: { key },
            relations: ['releases'],
        });

        if (module && module.dependencies && Array.isArray(module.dependencies) && module.dependencies.length > 0) {
            const ids: string[] = [];
            const keys: string[] = [];

            module.dependencies.forEach((d: any) => {
                if (typeof d === 'string') {
                    keys.push(d);
                } else if (d.id) {
                    ids.push(d.id);
                } else if (d.key) {
                    keys.push(d.key);
                }
            });

            let deps: any[] = [];

            if (ids.length > 0) {
                const idDeps = await this.moduleRepository.createQueryBuilder('m')
                    .select(['m.id', 'm.key', 'm.name', 'm.version'])
                    .where('m.id IN (:...ids)', { ids })
                    .getMany();
                deps = [...deps, ...idDeps];
            }

            if (keys.length > 0) {
                const keyDeps = await this.moduleRepository.createQueryBuilder('m')
                    .select(['m.id', 'm.key', 'm.name', 'm.version'])
                    .where('m.key IN (:...keys)', { keys })
                    .getMany();

                // Avoid duplicates
                keyDeps.forEach(kd => {
                    if (!deps.find(d => d.id === kd.id)) {
                        deps.push(kd);
                    }
                });
            }

            if (deps.length > 0) {
                (module as any).dependencies = deps;
            }
        }

        return module;
    }

    async search(paginationDto: PaginationDto): Promise<PaginatedResult<Module>> {
        const { q, page = 1, limit = 10 } = paginationDto;
        const queryBuilder = this.moduleRepository.createQueryBuilder('module');

        if (q) {
            queryBuilder.where('module.name ILIKE :query', { query: `%${q}%` })
                .orWhere('module.description ILIKE :query', { query: `%${q}%` })
                // .orWhere('CAST(module.menuItems AS TEXT) ILIKE :query', { query: `%${q}%` }) // Can be slow, keeping if desired
                ;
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

        // Dynamic path detection: priority to src (dev), fallback to dist (prod)
        const srcPath = path.join(process.cwd(), 'src', 'modules');
        const distPath = path.join(process.cwd(), 'dist', 'modules');

        const modulesDir = fs.existsSync(srcPath) ? srcPath : distPath;
        this.logger.log(`Using modules directory: ${modulesDir}`);

        if (!fs.existsSync(modulesDir)) {
            this.logger.warn(`Modules directory not found at ${modulesDir}`);
            return;
        }

        const moduleDirs = fs.readdirSync(modulesDir);

        const scannedKeys: string[] = [];
        let moduleIndex = 0;

        for (const dir of moduleDirs) {
            const moduleJsonPath = path.join(modulesDir, dir, 'module.json');
            if (fs.existsSync(moduleJsonPath)) {
                try {
                    const moduleDef = JSON.parse(fs.readFileSync(moduleJsonPath, 'utf8'));

                    // Try to read README.md
                    const readmePath = path.join(modulesDir, dir, 'README.md');
                    let readmeContent: string | null = null;
                    if (fs.existsSync(readmePath)) {
                        try {
                            readmeContent = fs.readFileSync(readmePath, 'utf8');
                        } catch (err) {
                            this.logger.warn(`Failed to read README.md for ${dir}: ${err.message}`);
                        }
                    }

                    if (moduleDef.id && moduleDef.key) {
                        // Stagger sync to avoid DDoS self
                        const syncDelay = 20000 + (moduleIndex * 5000);
                        await this.registerModule(moduleDef, readmeContent, syncDelay);
                        scannedKeys.push(moduleDef.key);
                        moduleIndex++;
                    } else {
                        this.logger.warn(`Invalid module.json in ${dir}: missing id or key`);
                    }
                } catch (error) {
                    this.logger.error(`Failed to load module.json for ${dir}: ${error.message}`);
                }
            }
        }

        // Cleanup: Remove modules from DB that are not in scannedKeys
        await this.cleanupObsoleteModules(scannedKeys);

        this.logger.log('Module scanning complete.');
    }

    private async cleanupObsoleteModules(activeKeys: string[]) {
        const allModules = await this.moduleRepository.find();
        const modulesToRemove = allModules.filter(m => !activeKeys.includes(m.key));

        if (modulesToRemove.length > 0) {
            this.logger.log(`Found ${modulesToRemove.length} obsolete modules. Cleaning up...`);
            for (const module of modulesToRemove) {
                this.logger.log(`Removing obsolete module: ${module.name} (${module.key})`);
                // Using remove() triggers subscribers for audit logging
                await this.moduleRepository.remove(module);
            }
        }
    }

    private async registerModule(def: any, readmeContent: string | null = null, syncDelay: number = 15000) {
        const existing = await this.moduleRepository.findOne({
            where: { key: def.key },
            relations: ['releases']
        });

        const moduleData = {
            id: def.id,
            key: def.key,
            name: def.name,
            version: def.version || '1.0.0',
            description: def.description,
            readme: readmeContent || undefined,
            menuItems: def.menuItems,
            dependencies: def.dependencies, // Now an array of objects
        };

        let module: Module;

        if (!existing) {
            this.logger.log(`Registering new module: ${def.name} (${def.key})`);
            module = await this.moduleRepository.save(this.moduleRepository.create(moduleData));
        } else {
            // Update module info if version changed or other fields modified
            if (this.compareVersions(def.version, existing.version) > 0 ||
                existing.name !== def.name ||
                existing.description !== def.description ||
                existing.readme !== readmeContent) {
                this.logger.log(`Updating module: ${def.name} (${def.key})`);
                Object.assign(existing, moduleData);
                module = await this.moduleRepository.save(existing);
            } else {
                // Also update dependencies and menu items if they changed even if version didn't
                existing.menuItems = def.menuItems;
                existing.dependencies = def.dependencies;
                module = await this.moduleRepository.save(existing);
            }
        }

        // Handle Cumulative Release Notes
        if (def.releaseNotes && Array.isArray(def.releaseNotes)) {
            for (const releaseDef of def.releaseNotes) {
                const version = releaseDef.version;
                const notesString = Array.isArray(releaseDef.notes)
                    ? releaseDef.notes.join('\n')
                    : String(releaseDef.notes);

                // Find if this specific version release already exists for this module
                const existingRelease = await this.releaseRepository.findOne({
                    where: { moduleId: module.id, version: version }
                });

                if (!existingRelease) {
                    this.logger.log(`Creating release notes for ${module.name} v${version}`);
                    await this.releaseRepository.save(this.releaseRepository.create({
                        moduleId: module.id,
                        version: version,
                        notes: notesString
                    }));
                } else if (existingRelease.notes !== notesString) {
                    this.logger.log(`Updating release notes for ${module.name} v${version}`);
                    existingRelease.notes = notesString;
                    await this.releaseRepository.save(existingRelease);
                }
            }
        }

        // Handle APIs synchronization
        if (def.apis && Array.isArray(def.apis)) {
            // Run in background after a delay to ensure server is listening for Swagger calls
            setTimeout(() => {
                this.apisService.syncApis(module.id, def.apis).catch(err => {
                    this.logger.error(`Erro na sincronização de APIs em background: ${err.message}`);
                });
            }, syncDelay); // Staggered delay
        }

        // Sync Permissions
        const permissionsToSync: { id: string, name: string, description: string }[] = [];

        // 1. Menu Items
        if (def.menuItems && Array.isArray(def.menuItems)) {
            def.menuItems.forEach((item: any) => {
                // New unified schema support
                if (item.permissions && typeof item.permissions === 'object') {
                    if (item.permissions.ALL) {
                        permissionsToSync.push({
                            id: item.permissions.ALL,
                            name: `Acesso a ${item.title || item.label}`,
                            description: item.permissions.description || `Permissão para acessar a tela ${item.title}`
                        });
                    }
                }
                // Legacy support (to be deprecated)
                else if (item.permission) {
                    permissionsToSync.push({
                        id: item.permission,
                        name: `Acesso a ${item.title || item.label}`,
                        description: item.permissionDescription || `Permissão para acessar a tela ${item.title}`
                    });
                }
            });
        }

        // 2. APIs
        if (def.apis && Array.isArray(def.apis)) {
            def.apis.forEach((api: any) => {
                const apiPerms = api.permissions;

                // New Unified Schema
                if (apiPerms && typeof apiPerms === 'object') {
                    const desc = apiPerms.description || `Permissões para API ${api.name}`;

                    // Handle ALL (Generic/Legacy wrapper)
                    if (apiPerms.ALL) {
                        if (!permissionsToSync.find(p => p.id === apiPerms.ALL)) {
                            permissionsToSync.push({
                                id: apiPerms.ALL,
                                name: `Gerenciar ${api.name}`,
                                description: desc
                            });
                        }
                    }

                    // Handle HTTP Methods
                    Object.entries(apiPerms).forEach(([key, val]) => {
                        if (['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].includes(key.toUpperCase())) {
                            const permKey = val as string;
                            if (!permissionsToSync.find(p => p.id === permKey)) {
                                permissionsToSync.push({
                                    id: permKey,
                                    name: `${key.toUpperCase()} ${api.name}`,
                                    description: `Permissão para ${key.toUpperCase()} em ${api.name}`
                                });
                            }
                        }
                    });
                }
                // Legacy Fallback (to be deprecated)
                else if (api.permission && typeof api.permission === 'string') {
                    if (!permissionsToSync.find(p => p.id === api.permission)) {
                        permissionsToSync.push({
                            id: api.permission,
                            name: `Gerenciar ${api.name}`,
                            description: api.permissionDescription || `Permissão para gerenciar ${api.name}`
                        });
                    }
                }
            });
        }

        // 3. Explicit 'permissions' block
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
