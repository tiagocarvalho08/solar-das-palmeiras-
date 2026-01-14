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

        const foundPermissions: string[] = [];

        for (const moduleName of modules) {
            const moduleJsonPath = path.join(modulesPath, moduleName, 'module.json');
            if (fs.existsSync(moduleJsonPath)) {
                try {
                    const content = fs.readFileSync(moduleJsonPath, 'utf8');
                    const moduleConfig = JSON.parse(content);

                    // Combine permissions from menuItems and apis
                    const items = [
                        ...(moduleConfig.menuItems || []),
                        ...(moduleConfig.apis || [])
                    ];

                    for (const item of items) {
                        if (item.permission) {
                            const permissionName = item.permission;
                            // ID format: modulo_permissao (as per requirement: id = nomeModulo_nomePermission)
                            const permissionId = `${moduleConfig.key}_${permissionName}`;

                            if (foundPermissions.includes(permissionId)) {
                                this.logger.warn(`Duplicate permission ID found: ${permissionId}`);
                                continue;
                            }

                            if (!item.permissionDescription) {
                                this.logger.error(`Permission ${permissionId} lacks description in module.json. Sincronization skipped for this item.`);
                                continue;
                            }

                            foundPermissions.push(permissionId);

                            await this.upsertPermission(permissionId, moduleConfig.key, permissionName, item.permissionDescription);
                        }
                    }
                } catch (error) {
                    this.logger.error(`Error processing module.json in ${moduleName}: ${error.message}`);
                }
            }
        }

        this.logger.log(`Permissions synchronization completed. ${foundPermissions.length} permissions synced.`);
    }

    private async upsertPermission(id: string, module: string, name: string, description: string) {
        let permission = await this.permissionRepository.findOne({ where: { id } });

        if (!permission) {
            permission = this.permissionRepository.create({
                id,
                module,
                name,
                description,
            });
        } else {
            permission.name = name;
            permission.description = description;
            permission.module = module;
        }

        await this.permissionRepository.save(permission);
    }
}
