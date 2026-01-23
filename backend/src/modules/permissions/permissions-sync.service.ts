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
        const modulesPath = path.join(process.cwd(), 'src', 'modules');
        this.logger.log(`Scanning for permissions in: ${modulesPath}`);
        if (!fs.existsSync(modulesPath)) {
            this.logger.error(`Modules path does not exist: ${modulesPath}`);
            return;
        }
        const modules = fs.readdirSync(modulesPath);

        const foundPermissionIds: string[] = [];
        const scannedModules: string[] = [];

        for (const moduleName of modules) {
            const moduleJsonPath = path.join(modulesPath, moduleName, 'module.json');
            if (fs.existsSync(moduleJsonPath)) {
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
                        if (item.permissions) {
                            // The permissions object can have multiple methods (GET, POST, ALL)
                            const perms = item.permissions;
                            const permissionKeys = Object.keys(perms).filter(key => key !== 'description');

                            for (const key of permissionKeys) {
                                const permissionName = perms[key];
                                const permissionId = `${moduleConfig.key}_${permissionName}`;
                                const description = perms.description || `Permission for ${key} in ${moduleName}`;

                                if (foundPermissionIds.includes(permissionId)) continue;
                                foundPermissionIds.push(permissionId);

                                await this.upsertPermission(permissionId, moduleConfig.key, permissionName, description);
                            }
                        }
                    }
                } catch (error) {
                    this.logger.error(`Error processing module.json in ${moduleName}: ${error.message}`);
                }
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
}
