import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, ILike } from 'typeorm';
import { Module } from './entities/module.entity';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class ModulesService implements OnModuleInit {
    private readonly logger = new Logger(ModulesService.name);

    constructor(
        @InjectRepository(Module)
        private readonly moduleRepository: Repository<Module>,
    ) { }

    async onModuleInit() {
        await this.scanAndRegisterModules();
    }

    async findAll() {
        return this.moduleRepository.find();
    }

    async search(query: string) {
        return this.moduleRepository.createQueryBuilder('module')
            .where('module.name ILIKE :query', { query: `%${query}%` })
            .orWhere('module.description ILIKE :query', { query: `%${query}%` })
            .orWhere('CAST(module.menuItems AS TEXT) ILIKE :query', { query: `%${query}%` })
            .getMany();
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
        const modulesDir = path.join(process.cwd(), 'src/modules');

        if (!fs.existsSync(modulesDir)) {
            this.logger.warn(`Modules directory not found at ${modulesDir}`);
            return;
        }

        const moduleDirs = fs.readdirSync(modulesDir);

        for (const dir of moduleDirs) {
            const moduleJsonPath = path.join(modulesDir, dir, 'module.json');
            if (fs.existsSync(moduleJsonPath)) {
                try {
                    const moduleDef = JSON.parse(fs.readFileSync(moduleJsonPath, 'utf8'));
                    if (moduleDef.id && moduleDef.key) {
                        await this.registerModule(moduleDef);
                    } else {
                        this.logger.warn(`Invalid module.json in ${dir}: missing id or key`);
                    }
                } catch (error) {
                    this.logger.error(`Failed to load module.json for ${dir}: ${error.message}`);
                }
            }
        }
        this.logger.log('Module scanning complete.');
    }

    private async registerModule(def: any) {
        const existing = await this.moduleRepository.findOne({ where: { key: def.key } });

        if (!existing) {
            this.logger.log(`Registering new module: ${def.name} (${def.key})`);
            const newModule = this.moduleRepository.create({
                id: def.id,
                key: def.key,
                name: def.name,
                version: def.version || '1.0.0',
                description: def.description,
                menuItems: def.menuItems,
                dependencies: def.dependencies,
            });
            await this.moduleRepository.save(newModule);
        } else {
            // Compare versions (simple string comparison for now, assuming semantic versioning)
            if (this.compareVersions(def.version, existing.version) > 0) {
                this.logger.log(`Updating module: ${def.name} (${def.key}) from ${existing.version} to ${def.version}`);
                existing.version = def.version;
                existing.name = def.name;
                existing.description = def.description;
                existing.menuItems = def.menuItems;
                existing.dependencies = def.dependencies;
                await this.moduleRepository.save(existing);
            }
        }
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
