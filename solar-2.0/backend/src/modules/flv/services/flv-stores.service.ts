import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Store } from '../entities/store.entity';
import { CreateStoreDto, UpdateStoreDto } from '../dto/store.dto';
import { isValidUuid } from '../utils/json-import-sync.utils';
import { AuditService } from '../../audit/audit.service';

@Injectable()
export class FlvStoresService {
    constructor(
        @InjectRepository(Store)
        private readonly storeRepository: Repository<Store>,
        private readonly dataSource: DataSource,
        private readonly auditService: AuditService
    ) {}

    async findAll(): Promise<Store[]> {
        return this.storeRepository.find({ order: { code: 'ASC' } });
    }

    async findOne(id: string): Promise<Store> {
        const store = await this.storeRepository.findOne({ where: { id } });
        if (!store) {
            throw new NotFoundException(`Loja com ID ${id} não encontrada`);
        }
        return store;
    }

    async create(dto: CreateStoreDto): Promise<Store> {
        const existing = await this.storeRepository.findOne({ where: { code: dto.code } });
        if (existing) {
            throw new ConflictException(`Loja com código ${dto.code} já cadastrada`);
        }
        const store = this.storeRepository.create(dto);
        return this.storeRepository.save(store);
    }

    async update(id: string, dto: UpdateStoreDto): Promise<Store> {
        const store = await this.findOne(id);
        Object.assign(store, dto);
        return this.storeRepository.save(store);
    }

    async remove(id: string): Promise<void> {
        const store = await this.findOne(id);
        await this.storeRepository.softRemove(store);
        await this.auditService.registerEvent({
            operation: 'FLV_STORE_SOFT_DELETE',
            moduleName: 'flv',
            detail: { table: 'flv_stores', recordId: id, code: store.code, name: store.name }
        });
    }

    async getTemplateJson() {
        return [
            {
                id: null,
                code: 'LJ1',
                name: 'Jardim Botânico',
                region: 'Brasília',
                cd: 'CD',
                manager: 'José Augusto'
            },
            {
                id: null,
                code: 'LJ2',
                name: 'Águas Claras',
                region: 'Brasília',
                cd: 'CD',
                manager: 'Mariana Silva'
            }
        ];
    }

    async exportJson() {
        const stores = await this.storeRepository.find({ order: { code: 'ASC' } });
        return stores.map(store => ({
            id: store.id,
            code: store.code,
            name: store.name,
            region: store.region,
            cd: store.cd,
            manager: store.manager
        }));
    }

    async importJson(data: any[]): Promise<{ importedCount: number; createdCount: number; updatedCount: number; deletedCount: number; warnings: string[] }> {
        if (!Array.isArray(data)) {
            throw new BadRequestException('Os dados de importação devem ser um array JSON.');
        }

        return this.dataSource.transaction(async manager => {
            const storeRepository = manager.getRepository(Store);
            let createdCount = 0;
            let updatedCount = 0;
            const warnings: string[] = [];
            const keptIds = new Set<string>();

            for (const item of data) {
                if (item.id && !isValidUuid(String(item.id))) {
                    warnings.push(`Loja "${item.code || item.name || 'sem identificação'}" ignorada por ID inválido.`);
                    continue;
                }

                if (!item.code) {
                    warnings.push('Item ignorado por falta de código da loja.');
                    continue;
                }
                if (!item.name) {
                    warnings.push(`Loja com código "${item.code}" ignorada por falta de nome.`);
                    continue;
                }

                let store = item.id ? await storeRepository.findOne({ where: { id: item.id }, withDeleted: true }) : null;
                if (!store) {
                    store = storeRepository.create({
                        id: item.id || undefined,
                        code: item.code,
                        name: item.name,
                        region: item.region || '',
                        cd: item.cd || '',
                        manager: item.manager || ''
                    });
                    createdCount++;
                } else {
                    if (store.deletedAt) {
                        store.deletedAt = null;
                    }
                    store.code = item.code;
                    store.name = item.name;
                    store.region = item.region !== undefined ? item.region : store.region;
                    store.cd = item.cd !== undefined ? item.cd : store.cd;
                    store.manager = item.manager !== undefined ? item.manager : store.manager;
                    updatedCount++;
                }

                const savedStore = await storeRepository.save(store);
                keptIds.add(savedStore.id);
            }

            const existingStores = await storeRepository.find();
            const storesToDelete = existingStores.filter(store => !keptIds.has(store.id));

            if (storesToDelete.length > 0) {
                await storeRepository.softRemove(storesToDelete);
                for (const store of storesToDelete) {
                    await this.auditService.registerEvent({
                        operation: 'FLV_STORE_IMPORT_SOFT_DELETE',
                        moduleName: 'flv',
                        detail: { table: 'flv_stores', recordId: store.id, code: store.code, name: store.name }
                    });
                }
            }

            return {
                importedCount: createdCount + updatedCount,
                createdCount,
                updatedCount,
                deletedCount: storesToDelete.length,
                warnings
            };
        });
    }
}
