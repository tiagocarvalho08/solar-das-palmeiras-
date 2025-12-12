import { Injectable, NotFoundException, ConflictException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, MoreThanOrEqual, LessThanOrEqual, Brackets, Not } from 'typeorm';
import { OrganizationalUnit } from './organizational-unit.entity';

@Injectable()
export class OrganizationalUnitService {
    private readonly logger = new Logger(OrganizationalUnitService.name);

    constructor(
        @InjectRepository(OrganizationalUnit)
        private readonly ouRepository: Repository<OrganizationalUnit>,
    ) { }

    // Otel simulation helper
    private trace(operation: string, status: 'start' | 'success' | 'error', details?: any) {
        // In a real scenario, this would send data to Otel
        console.log(`[OTEL] organizational-units.${operation}.${status}`, details ? JSON.stringify(details) : '');
    }

    async findAll(page: number = 1, limit: number = 10, search?: string, parentId?: string, validAt?: string): Promise<{ items: OrganizationalUnit[]; meta: any }> {
        this.trace('list', 'start', { page, limit, search });
        try {
            const query = this.ouRepository.createQueryBuilder('ou')
                .leftJoinAndSelect('ou.addresses', 'addresses')
                .leftJoinAndSelect('addresses.master', 'addressMaster')
                .leftJoinAndSelect('ou.costCenter', 'costCenter')
                .leftJoinAndSelect('ou.parent', 'parent'); // Only fetching direct parent for listing to avoid heavy load

            if (search) {
                query.andWhere(new Brackets(qb => {
                    qb.where('ou.name ILIKE :search', { search: `%${search}%` })
                        .orWhere('ou.code ILIKE :search', { search: `%${search}%` })
                        .orWhere('ou.acronym ILIKE :search', { search: `%${search}%` });
                }));
            }

            if (parentId) {
                query.andWhere('ou.parent_id = :parentId', { parentId });
            }

            if (validAt) {
                const date = new Date(validAt).toISOString().split('T')[0];
                query.andWhere('ou.start_date <= :date', { date })
                    .andWhere(new Brackets(qb => {
                        qb.where('ou.end_date IS NULL')
                            .orWhere('ou.end_date >= :date', { date });
                    }));
            }

            query.orderBy('ou.createdAt', 'DESC')
                .skip((page - 1) * limit)
                .take(limit);

            const [items, total] = await query.getManyAndCount();

            this.trace('list', 'success', { count: items.length });
            return {
                items,
                meta: {
                    total,
                    page,
                    limit,
                    totalPages: Math.ceil(total / limit),
                }
            };
        } catch (error) {
            this.trace('list', 'error', { error: error.message });
            throw error;
        }
    }

    // Helper to build tree structure recursively (simple version for now)
    async getTree(): Promise<OrganizationalUnit[]> {
        this.trace('tree', 'start');
        // Warning: This loads everything. For large datasets, use a closure table or paginated lazy loading.
        // Assuming OU count is reasonable (< 1000) for this implementation.
        const allNodes = await this.ouRepository.find({ relations: ['children'] });

        // Filter root nodes (no parent) and TypeORM should have mapped children automatically
        // However, find() with relations usually fetches only 1 level deep or creates simple joins.
        // For a true tree builder, we often fetch all flat and rebuild in memory.

        const qb = this.ouRepository.createQueryBuilder('ou')
            .leftJoinAndSelect('ou.children', 'children')
            .where('ou.parent_id IS NULL');

        // Note: Recursive loading in TypeORM is tricky.
        // Simplified approach: Fetch roots, let frontend or subsequent calls handle deep nesting or assume 1-2 levels for MVP.
        // Better for full tree: Fetch ALL items flat and reconstruct in JS.
        const allItems = await this.ouRepository.find();

        const buildTree = (items: OrganizationalUnit[], parentId: string | null = null): OrganizationalUnit[] => {
            return items
                .filter(item => item.parentId === parentId)
                .map(item => ({
                    ...item,
                    children: buildTree(items, item.id)
                } as OrganizationalUnit));
        };

        const tree = buildTree(allItems, null);
        this.trace('tree', 'success');
        return tree;
    }

    async findOne(id: string): Promise<OrganizationalUnit> {
        this.trace('findOne', 'start', { id });
        const ou = await this.ouRepository.findOne({
            where: { id },
            relations: ['addresses', 'addresses.master', 'costCenter', 'parent', 'children']
        });
        if (!ou) {
            this.trace('findOne', 'error', { message: 'Not Found' });
            throw new NotFoundException(`Organizational Unit with ID ${id} not found`);
        }
        this.trace('findOne', 'success');
        return ou;
    }

    async create(data: Partial<OrganizationalUnit>): Promise<OrganizationalUnit> {
        this.trace('create', 'start', data);

        // 1. Validate Unique Code
        const existing = await this.ouRepository.findOne({ where: { code: data.code } });
        if (existing) {
            throw new ConflictException(`Code ${data.code} already exists`);
        }

        // 2. Validate Dates
        if (data.startDate && data.endDate) {
            if (new Date(data.startDate) > new Date(data.endDate)) {
                throw new BadRequestException('Start date must be before or equal to End date');
            }
        } else if (!data.startDate) {
            throw new BadRequestException('Start date is required');
        }

        // 3. Create
        // @ts-ignore - addressIds is not in entity but used for dto
        const { addressIds, ...rest } = data;
        const ou = this.ouRepository.create(rest);

        if (addressIds && Array.isArray(addressIds)) {
            ou.addresses = addressIds.map(id => ({ id } as any));
        }
        try {
            const saved = await this.ouRepository.save(ou);
            this.trace('create', 'success', { id: saved.id });
            return saved;
        } catch (error) {
            this.trace('create', 'error', { error: error.message });
            throw error;
        }
    }

    async update(id: string, data: Partial<OrganizationalUnit>): Promise<OrganizationalUnit> {
        this.trace('update', 'start', { id, ...data });

        const ou = await this.findOne(id);

        // 1. Validate Code Uniqueness if changed
        if (data.code && data.code !== ou.code) {
            const existing = await this.ouRepository.findOne({ where: { code: data.code, id: Not(id) } });
            if (existing) throw new ConflictException(`Code ${data.code} already exists`);
        }

        // 2. Validate Dates
        const start = data.startDate ? new Date(data.startDate) : new Date(ou.startDate);
        const end = data.endDate !== undefined ? (data.endDate ? new Date(data.endDate) : null) : (ou.endDate ? new Date(ou.endDate) : null);

        if (end && start > end) {
            throw new BadRequestException('Start date must be before or equal to End date');
        }

        // 3. Prevent Cycles (Simple check: cannot set parent to self or one of its descendants)
        if (data.parentId) {
            if (data.parentId === id) {
                throw new BadRequestException('Cannot set parent to self');
            }
            // Check if new parent is a descendant of current node
            // This requires traversing up from new parent to see if we hit current node
            // (Actually we need to traverse UP from the new parent. If we find 'id', then 'id' is an ancestor of 'new parent', so making 'new parent' a child of 'id' creates a cycle?
            // Wait. We are setting ou.parent = newParent.
            // Cycle happens if newParent is currently a child/descendant of ou.
            // So we need to check if 'ou' is an ancestor of 'newParent'.

            // Simplified cycle check: Fetch all ancestors of newParent
            let current = await this.ouRepository.findOne({ where: { id: data.parentId } });
            while (current) {
                if (current.id === id) {
                    throw new BadRequestException('Cannot set parent to a descendant (Cycle detected)');
                }
                if (!current.parentId) break;
                current = await this.ouRepository.findOne({ where: { id: current.parentId } });
            }
        }

        // @ts-ignore
        const { addressIds, ...rest } = data;
        Object.assign(ou, rest);

        if (addressIds && Array.isArray(addressIds)) {
            ou.addresses = addressIds.map(id => ({ id } as any));
        }

        const saved = await this.ouRepository.save(ou);
        this.trace('update', 'success', { id: saved.id });
        return saved;
    }

    async remove(id: string): Promise<void> {
        this.trace('remove', 'start', { id });
        const ou = await this.findOne(id);

        // Check for children
        const childrenCount = await this.ouRepository.count({ where: { parentId: id } });
        if (childrenCount > 0) {
            throw new BadRequestException('Cannot remove Organizational Unit with children. Please reassign or remove children first.');
        }

        await this.ouRepository.remove(ou);
        this.trace('remove', 'success');
    }
}
