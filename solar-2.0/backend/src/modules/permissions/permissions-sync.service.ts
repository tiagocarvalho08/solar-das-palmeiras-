import { Injectable, OnApplicationBootstrap, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Permission } from './entities/permission.entity';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class PermissionsSyncService implements OnApplicationBootstrap {
    private readonly logger = new Logger(PermissionsSyncService.name);

    constructor(
        @InjectRepository(Permission)
        private readonly permissionRepository: Repository<Permission>,
    ) { }

    async onApplicationBootstrap() {
        this.logger.log('Starting permissions synchronization...');
        await this.syncPermissions();
    }

    async syncPermissions() {
        const srcPath = path.join(process.cwd(), 'src', 'modules');
        const distPath = path.join(process.cwd(), 'dist', 'modules');
        const modulesPath = fs.existsSync(srcPath) ? srcPath : distPath;
        this.logger.log(`Scanning for permissions in: ${modulesPath}`);
        if (!fs.existsSync(modulesPath)) {
            this.logger.error(`Modules path does not exist: ${modulesPath}`);
            return;
        }

        const foundPermissionIds: string[] = [];
        const scannedModules: string[] = [];
        const moduleJsonPaths = this.findModuleJsons(modulesPath);
        this.logger.log(`Found ${moduleJsonPaths.length} module.json files in ${modulesPath}`);

        for (const moduleJsonPath of moduleJsonPaths) {
            const moduleDir = path.dirname(moduleJsonPath);
            const moduleName = path.basename(moduleDir);
            try {
                const content = fs.readFileSync(moduleJsonPath, 'utf8');
                const moduleConfig = JSON.parse(content);
                scannedModules.push(moduleConfig.key);

                // Permissions are inside the "permissions" property of menuItems or apis
                const items = [
                    ...(moduleConfig.menuItems || []),
                    ...(moduleConfig.apis || [])
                ];

                for (const item of items) {
                    // Estrutura NOVA: "permissions": { "GET": "viewX", "POST": "manageX", "description": "..." }
                    if (item.permissions) {
                        const perms = item.permissions;
                        const permissionKeys = Object.keys(perms).filter(key => key !== 'description');

                        for (const key of permissionKeys) {
                            const permissionId = perms[key];
                            const description = perms.description || `Permission for ${key} in ${moduleName}`;

                            if (foundPermissionIds.includes(permissionId)) continue;
                            foundPermissionIds.push(permissionId);

                            await this.upsertPermission(permissionId, moduleConfig.key, permissionId, description);
                        }
                    }

                    // Estrutura ANTIGA: "permission": "viewX", "permissionDescription": "..."
                    if (item.permission && typeof item.permission === 'string') {
                        const permissionId = item.permission;
                        const description = item.permissionDescription || `Permission ${permissionId} for ${moduleName}`;

                        if (!foundPermissionIds.includes(permissionId)) {
                            foundPermissionIds.push(permissionId);
                            await this.upsertPermission(permissionId, moduleConfig.key, permissionId, description);
                        }
                    }
                }
            } catch (error) {
                this.logger.error(`Error processing module.json in ${moduleName}: ${error.message}`);
            }
        }

        // Logic for deactivating obsolete permissions
        if (scannedModules.length > 0) {
            const permissionsInDb = await this.permissionRepository.find();

            for (const dbPerm of permissionsInDb) {
                // If the permission belongs to a module we just scanned, but it's not in the 'found' list
                if (scannedModules.includes(dbPerm.module) && !foundPermissionIds.includes(dbPerm.id)) {
                    if (!dbPerm.endDate) {
                        this.logger.warn(`Deactivating obsolete permission: ${dbPerm.id} (Module: ${dbPerm.module})`);
                        dbPerm.endDate = new Date();
                        await this.permissionRepository.save(dbPerm);
                    }
                }
            }
        }

        this.logger.log(`Permissions synchronization completed. ${foundPermissionIds.length} permissions valid, processed across ${scannedModules.length} modules.`);
    }

    private async upsertPermission(id: string, module: string, name: string, description: string) {
        let permission = await this.permissionRepository.findOne({ where: { id } });

        if (!permission) {
            permission = this.permissionRepository.create({
                id,
                module,
                name,
                description,
                endDate: null // Ensure it's active if new
            });
        } else {
            permission.name = name;
            permission.description = description;
            permission.module = module;
            permission.endDate = null; // Re-activate if it was previously deactivated
        }

        await this.permissionRepository.save(permission);
    }

    private findModuleJsons(dir: string): string[] {
        let results: string[] = [];
        if (!fs.existsSync(dir)) return results;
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
}
