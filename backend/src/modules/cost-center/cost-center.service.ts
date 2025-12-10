import { Injectable, Logger, ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CostCenter } from './cost-center.entity';

@Injectable()
export class CostCenterService {
    private readonly logger = new Logger(CostCenterService.name);

    constructor(
        @InjectRepository(CostCenter)
        private costCenterRepository: Repository<CostCenter>,
    ) { }

    // Otel tracing simulation (as per request)
    private trace(operation: string, details: any) {
        this.logger.log(`[Trace Start] ${operation} - ${JSON.stringify(details)}`);
        const startTime = Date.now();
        return () => {
            const duration = Date.now() - startTime;
            this.logger.log(`[Trace End] ${operation} - Duration: ${duration}ms`);
        };
    }

    async findAll(page = 1, limit = 20, search?: string, isActive?: string) {
        const endTrace = this.trace('findAll', { page, limit, search, isActive });

        const qb = this.costCenterRepository.createQueryBuilder('cc');

        if (search) {
            qb.andWhere('(cc.code ILIKE :search OR cc.name ILIKE :search)', { search: `%${search}%` });
        }

        if (isActive !== undefined && isActive !== 'all') {
            qb.andWhere('cc.isActive = :isActive', { isActive: isActive === 'true' });
        }

        qb.orderBy('cc.code', 'ASC');
        qb.skip((page - 1) * limit).take(limit);

        const [items, total] = await qb.getManyAndCount();

        endTrace();

        return {
            items,
            meta: {
                total,
                page,
                limit,
                pages: Math.ceil(total / limit),
            },
        };
    }

    async findOne(id: string): Promise<CostCenter> {
        const endTrace = this.trace('findOne', { id });
        const costCenter = await this.costCenterRepository.findOne({ where: { id } });
        endTrace();

        if (!costCenter) {
            throw new NotFoundException(`Cost Center not found: ${id}`);
        }

        return costCenter;
    }

    async create(data: { code: string; name: string; description?: string }): Promise<CostCenter> {
        const endTrace = this.trace('create', { code: data.code });

        if (!data.code || !data.name) {
            throw new BadRequestException('Code and Name are required');
        }

        const existing = await this.costCenterRepository.findOne({ where: { code: data.code } });
        if (existing) {
            throw new ConflictException(`Cost Center with code '${data.code}' already exists`);
        }

        const costCenter = this.costCenterRepository.create({
            code: data.code,
            name: data.name,
            description: data.description,
            isActive: true,
        });

        const saved = await this.costCenterRepository.save(costCenter);
        endTrace();
        return saved;
    }

    async update(id: string, data: { code: string; name: string; description?: string; isActive?: boolean }): Promise<CostCenter> {
        const endTrace = this.trace('update', { id, code: data.code });

        const costCenter = await this.findOne(id);

        if (data.code && data.code !== costCenter.code) {
            const existing = await this.costCenterRepository.findOne({ where: { code: data.code } });
            if (existing) {
                throw new ConflictException(`Cost Center with code '${data.code}' already exists`);
            }
            costCenter.code = data.code;
        }

        if (data.name) costCenter.name = data.name;
        if (data.description !== undefined) costCenter.description = data.description;
        if (data.isActive !== undefined) costCenter.isActive = data.isActive;

        const saved = await this.costCenterRepository.save(costCenter);
        endTrace();
        return saved;
    }

    async setStatus(id: string, isActive: boolean): Promise<CostCenter> {
        const endTrace = this.trace('setStatus', { id, isActive });
        const costCenter = await this.findOne(id);
        costCenter.isActive = isActive;
        const saved = await this.costCenterRepository.save(costCenter);
        endTrace();
        return saved;
    }
}
