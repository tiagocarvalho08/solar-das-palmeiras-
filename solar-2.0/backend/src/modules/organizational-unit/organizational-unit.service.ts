/** Última modificação: 2026-04-22 14:43 */
import * as crypto from 'crypto';
import { PaginationDto, Order } from '../../common/dto/pagination.dto';
import { PaginatedResult } from '../../common/interfaces/paginated-result.interface';
import { TypeORMQueryBuilder } from '../../common/utils/typeorm-query-builder';
import { Injectable, NotFoundException, ConflictException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, MoreThanOrEqual, LessThanOrEqual, Brackets, Not, In } from 'typeorm';
import { OrganizationalUnit } from './organizational-unit.entity';
import { User } from '../users/user.entity';
import { OrganizationalUnitManagerHistory } from './organizational-unit-manager-history.entity';

@Injectable()
export class OrganizationalUnitService {
    private readonly logger = new Logger(OrganizationalUnitService.name);

    constructor(
        @InjectRepository(OrganizationalUnit)
        private readonly ouRepository: Repository<OrganizationalUnit>,
        @InjectRepository(User)
        private readonly userRepository: Repository<User>,
        @InjectRepository(OrganizationalUnitManagerHistory)
        private readonly historyRepository: Repository<OrganizationalUnitManagerHistory>,
    ) { }

    // Otel simulation helper
    private trace(operation: string, status: 'start' | 'success' | 'error', details?: any) {
        // In a real scenario, this would send data to Otel
        console.log(`[OTEL] organizational-units.${operation}.${status}`, details ? JSON.stringify(details) : '');
    }

    async findAll(paginationDto: PaginationDto): Promise<PaginatedResult<OrganizationalUnit>> {
        const { page = 1, limit = 10, q, filters, sort, order = Order.ASC } = paginationDto;
        const search = q;
        const parentId = filters?.parentId;
        const validAt = filters?.validAt;

        this.trace('list', 'start', { page, limit, search });
        try {
            const query = this.ouRepository.createQueryBuilder('ou')
                .leftJoinAndSelect('ou.addresses', 'addresses')
                .leftJoinAndSelect('addresses.master', 'addressMaster')
                .leftJoinAndSelect('ou.costCenter', 'costCenter')
                .leftJoinAndSelect('ou.manager', 'manager')
                .leftJoinAndSelect('ou.parent', 'parent');

            // Apply standard filters first (excluding special ones if handled manually)
            // We clone filters to remove special keys if we want to avoid double filtering, 
            // but TypeORMQueryBuilder tries to match columns. 'validAt' is likely not a column so it will be ignored or cause error if we are not careful.
            // Better to pass only safe filters to TypeORMQueryBuilder or let it handle column checks if implemented.
            // My TypeORMQueryBuilder assumes keys are columns or relations. 'validAt' is NOT.
            // So we should sanitize filters for the builder.
            const standardFilters = { ...filters };
            delete standardFilters.validAt;
            delete standardFilters.parentId; // handled manually below or let it pass if column exists? parentId is a column (snake_case parent_id, prop parentId). 
            // TypeORMQueryBuilder uses prop names. 'parentId' is prop name? Entity has 'parent'. Relation id column 'parentId'. ok.
            // But logic below was 'ou.parent_id = :parentId'. Entity usually has 'parentId' column property.
            // Let's rely on manual handling for now for backward compat and existing logic.

            // Standard generic filters
            TypeORMQueryBuilder.applyFilters(query, standardFilters);
 
            const managerId = filters?.managerId;
 
            if (managerId) {
                query.andWhere('ou.managerId = :managerId', { managerId });
            }

            if (search) {
                query.andWhere(new Brackets(qb => {
                    qb.where('ou.name ILIKE :search', { search: `%${search}%` })
                        .orWhere('ou.code ILIKE :search', { search: `%${search}%` })
                        .orWhere('ou.acronym ILIKE :search', { search: `%${search}%` });
                }));
            }

            if (parentId) {
                query.andWhere('ou.parentId = :parentId', { parentId });
            }

            if (validAt) {
                const date = new Date(validAt).toISOString().split('T')[0];
                query.andWhere('ou.startDate <= :date', { date })
                    .andWhere(new Brackets(qb => {
                        qb.where('ou.endDate IS NULL')
                            .orWhere('ou.endDate >= :date', { date });
                    }));
            }

            if (sort) {
                query.orderBy(`ou.${sort}`, order);
            } else {
                query.orderBy('ou.createdAt', 'DESC');
            }

            query.skip((page - 1) * limit)
                .take(limit);

            const [data, total] = await query.getManyAndCount();

            this.trace('list', 'success', { count: data.length });
            return {
                data,
                meta: {
                    total,
                    page: Number(page),
                    limit: Number(limit),
                    lastPage: Math.ceil(total / limit),
                }
            };
        } catch (error) {
            this.trace('list', 'error', { error: error.message });
            throw error;
        }
    }

    async getTree(): Promise<OrganizationalUnit[]> {
        this.trace('tree', 'start');
        const allItems = await this.ouRepository.find({ relations: ['manager'] });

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
            relations: ['addresses', 'addresses.master', 'costCenter', 'parent', 'children', 'manager']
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

        const existing = await this.ouRepository.findOne({ where: { code: data.code } });
        if (existing) {
            throw new ConflictException(`Code ${data.code} already exists`);
        }

        if (data.startDate && data.endDate) {
            if (new Date(data.startDate) > new Date(data.endDate)) {
                throw new BadRequestException('Start date must be before or equal to End date');
            }
        } else if (!data.startDate) {
            throw new BadRequestException('Start date is required');
        }

        // @ts-ignore
        const { addressIds, managerId, costCenterId, parentId, ...rest } = data;

        // Use Raw SQL for insertion to guarantee Foreign Keys are set despite TypeORM metadata (insert: false)
        // We assume ID is auto-generated (UUID default). If not, we might need to generate it, but usually standard entities have default.
        // Based on issues, using RETURNING * is best.

        try {
            const result = await this.ouRepository.query(
                `INSERT INTO organizational_units_base (
                    code, 
                    name, 
                    acronym, 
                    description, 
                    start_date, 
                    end_date, 
                    cost_center_id, 
                    parent_id
                ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) 
                RETURNING *`,
                [
                    rest.code,
                    rest.name,
                    rest.acronym,
                    rest.description || null,
                    rest.startDate,
                    rest.endDate || null,
                    costCenterId || null, // Ensure null if undefined
                    parentId || null      // Ensure null if undefined
                ]
            );

            const saved = result[0];

            // Handle Addresses (Many-to-Many) manually
            if (addressIds && Array.isArray(addressIds) && addressIds.length > 0) {
                // Construct bulk insert for addresses
                const addressValues = addressIds.map(addrId => `('${saved.id}', '${addrId}')`).join(',');
                await this.ouRepository.query(
                    `INSERT INTO organizational_units_addresses (organizational_unit_id, address_id) VALUES ${addressValues}`
                );
                // Reload to get populated addresses if needed, or just return saved
                // For consistency with TypeORM return, we might want to attach them, but returning the basic object is usually enough for the API response or a subsequent fetch.
            }

            // Map back snake_case to camelCase for the return if needed, or just reload
            // Reloading is safer to ensure we return a proper Entity instance
            const reloaded = await this.ouRepository.findOne({
                where: { id: saved.id },
                relations: ['addresses', 'costCenter', 'parent']
            });

            this.trace('create', 'success', { id: saved.id });
            return reloaded!;

        } catch (error) {
            this.trace('create', 'error', { error: error.message });
            // Handle unique constraint violations if race condition occurred
            if (error.code === '23505') { // Postgres unique_violation
                throw new ConflictException(`Code ${data.code} already exists`);
            }
            if (error.code === '23502') { // not_null_violation
                throw new BadRequestException(`Missing required field: ${error.column}`);
            }
            throw error;
        }
    }

    async update(id: string, data: Partial<OrganizationalUnit>): Promise<OrganizationalUnit> {
        this.trace('update', 'start', { id, ...data });

        const ou = await this.findOne(id);

        if (data.code && data.code !== ou.code) {
            const existing = await this.ouRepository.findOne({ where: { code: data.code, id: Not(id) } });
            if (existing) throw new ConflictException(`Code ${data.code} already exists`);
        }

        const start = data.startDate ? new Date(data.startDate) : new Date(ou.startDate);
        const end = data.endDate !== undefined ? (data.endDate ? new Date(data.endDate) : null) : (ou.endDate ? new Date(ou.endDate) : null);

        if (end && start > end) {
            throw new BadRequestException('Start date must be before or equal to End date');
        }

        if (data.parentId) {
            if (data.parentId === id) {
                throw new BadRequestException('Cannot set parent to self');
            }
            let current = await this.ouRepository.findOne({ where: { id: data.parentId } });
            while (current) {
                if (current.id === id) {
                    throw new BadRequestException('Cannot set parent to a descendant (Cycle detected)');
                }
                if (!current.parentId) break;
                current = await this.ouRepository.findOne({ where: { id: current.parentId } });
            }
        }

        const input: any = data;
        const { addressIds, managerId, costCenterId, parentId, ...rest } = input;

        // Use Raw SQL for update to ensure all fields including FKs are updated
        // and avoid UpdateValuesMissingError when only FKs or addresses change.
        try {
            await this.ouRepository.query(
                `UPDATE organizational_units_base SET 
                    code = $1, 
                    name = $2, 
                    acronym = $3, 
                    description = $4, 
                    start_date = $5, 
                    end_date = $6, 
                    cost_center_id = $7, 
                    parent_id = $8,
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = $9`,
                [
                    rest.code !== undefined ? rest.code : ou.code,
                    rest.name !== undefined ? rest.name : ou.name,
                    rest.acronym !== undefined ? rest.acronym : ou.acronym,
                    rest.description !== undefined ? rest.description : ou.description,
                    rest.startDate !== undefined ? rest.startDate : ou.startDate,
                    rest.endDate !== undefined ? rest.endDate : ou.endDate,
                    costCenterId !== undefined ? (costCenterId || null) : ou.costCenterId,
                    parentId !== undefined ? (parentId || null) : ou.parentId,
                    id
                ]
            );

            // Handle Addresses (Many-to-Many) manually
            if (addressIds && Array.isArray(addressIds)) {
                // Remove all existing addresses for this unit
                await this.ouRepository.query(
                    `DELETE FROM organizational_units_addresses WHERE organizational_unit_id = $1`,
                    [id]
                );

                // Insert new addresses if any
                if (addressIds.length > 0) {
                    const addressValues = addressIds.map(addrId => `('${id}', '${addrId}')`).join(',');
                    await this.ouRepository.query(
                        `INSERT INTO organizational_units_addresses (organizational_unit_id, address_id) VALUES ${addressValues}`
                    );
                }
            }

            const updated = await this.findOne(id);
            this.trace('update', 'success', { id: updated.id });
            return updated;

        } catch (error) {
            this.trace('update', 'error', { error: error.message });
            if (error.code === '23505') {
                throw new ConflictException(`Code ${data.code} already exists`);
            }
            throw error;
        }
    }

    async remove(id: string): Promise<void> {
        this.trace('remove', 'start', { id });
        const ou = await this.findOne(id);

        const childrenCount = await this.ouRepository.count({ where: { parentId: id } });
        if (childrenCount > 0) {
            throw new BadRequestException('Cannot remove Organizational Unit with children. Please reassign or remove children first.');
        }

        await this.ouRepository.remove(ou);
        this.trace('remove', 'success');
    }

    // --- Hierarchy Management ---

    async setManager(unitId: string, managerId: string): Promise<void> {
        this.trace('setManager', 'start', { unitId, managerId });

        try {
            const unit = await this.findOne(unitId);
            const user = await this.userRepository.findOne({
                where: { id: managerId },
                relations: ['organizationalUnit']
            });

            if (!user) {
                throw new NotFoundException(`User with ID ${managerId} not found`);
            }

            const currentUnitId = user.organizationalUnitId || user.organizationalUnit?.id;
            console.log(`[setManager] User current unit: ${currentUnitId}, Target unit: ${unitId}`);

            if (currentUnitId !== unitId) {
                console.log(`[setManager] Transferring user ${managerId} to unit ${unitId}`);

                // Logic to remove from old unit manager position if applicable
                if (currentUnitId) {
                    const currentUnit = await this.ouRepository.findOne({ where: { id: currentUnitId } });
                    if (currentUnit && currentUnit.managerId === managerId) {
                        console.log(`[setManager] Removing user ${managerId} from management of old unit ${currentUnitId}`);
                        // Unset manager in old unit
                        await this.ouRepository.query(
                            `UPDATE organizational_units_base SET manager_id = NULL WHERE id = $1`,
                            [currentUnitId]
                        );

                        // Close history for old unit
                        const oldHistory = await this.historyRepository.findOne({
                            where: {
                                organizationalUnitId: currentUnitId,
                                managerId: managerId,
                                endDate: IsNull()
                            }
                        });
                        if (oldHistory) {
                            oldHistory.endDate = new Date();
                            await this.historyRepository.save(oldHistory);
                        }
                    }
                }

                // Auto-assign user to the organizational unit if not already assigned
                await this.userRepository.query(
                    `UPDATE users_users SET organizational_unit_id = $1 WHERE id = $2`,
                    [unitId, managerId]
                );
            }

            if (unit.managerId === managerId) {
                console.log(`[setManager] User is already manager of this unit.`);
                return;
            }

            if (unit.managerId) {
                const activeHistory = await this.historyRepository.findOne({
                    where: {
                        organizationalUnitId: unitId,
                        managerId: unit.managerId,
                        endDate: IsNull()
                    }
                });
                if (activeHistory) {
                    activeHistory.endDate = new Date();
                    await this.historyRepository.save(activeHistory);
                }
            }

            // Use Raw SQL for unit update as well
            await this.ouRepository.query(
                `UPDATE organizational_units_base SET manager_id = $1 WHERE id = $2`,
                [managerId, unitId]
            );

            // Fix: Use Raw SQL for history creation to guarantee IDs are set
            // TypeORM fails with insert: false columns even when using relations
            const historyId = crypto.randomUUID();
            await this.historyRepository.query(
                `INSERT INTO organizational_units_manager_histories (
                    id,
                    organizational_unit_id, 
                    manager_id, 
                    start_date,
                    created_at,
                    updated_at
                ) VALUES ($1, $2, $3, $4, DEFAULT, DEFAULT)`,
                [historyId, unitId, managerId, new Date()]
            );

            this.trace('setManager', 'success');
        } catch (error) {
            console.error(`[setManager] Error setting manager:`, error);
            this.trace('setManager', 'error', { error: error.message });
            throw error;
        }
    }

    async addUsers(unitId: string, userIds: string[]): Promise<void> {
        this.trace('addUsers', 'start', { unitId, count: userIds.length });
        // Use Raw SQL for bulk update
        await this.userRepository.query(
            `UPDATE users_users SET organizational_unit_id = $1 WHERE id = ANY($2)`,
            [unitId, userIds]
        );
        this.trace('addUsers', 'success');
    }

    async removeUsers(unitId: string, userIds: string[]): Promise<void> {
        this.trace('removeUsers', 'start', { unitId, count: userIds.length });

        // Check if any of the removed users is the current manager
        // We can do this efficiently in SQL or by fetching the unit
        // Since we need to update the history anyway if manager is removed (optional but good practice),
        // let's do a quick check.
        // Actually, strictly satisfying "remove him as manager", we can just run the update:
        // Set manager_id to NULL if manager_id is IN userIds

        await this.ouRepository.query(
            `UPDATE organizational_units_base SET manager_id = NULL WHERE id = $1 AND manager_id = ANY($2)`,
            [unitId, userIds]
        );

        // Then remove users from unit
        await this.userRepository.query(
            `UPDATE users_users SET organizational_unit_id = NULL WHERE id = ANY($1) AND organizational_unit_id = $2`,
            [userIds, unitId]
        );
        this.trace('removeUsers', 'success');
    }

    async getUsers(unitId: string): Promise<User[]> {
        return this.userRepository.find({ where: { organizationalUnitId: unitId } });
    }

    async findDescendantIds(rootId: string): Promise<string[]> {
        // Recursive CTE to find all descendant IDs
        const result = await this.ouRepository.query(`
            WITH RECURSIVE subordinates AS (
                SELECT id FROM organizational_units_base WHERE id = $1
                UNION
                SELECT ou.id FROM organizational_units_base ou
                INNER JOIN subordinates s ON s.id = ou.parent_id
            )
            SELECT id FROM subordinates
        `, [rootId]);

        return result.map((row: any) => row.id);
    }
}
