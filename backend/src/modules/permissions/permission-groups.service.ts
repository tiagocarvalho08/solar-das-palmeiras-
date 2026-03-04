import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { PermissionGroup, PermissionGroupStatus } from './entities/permission-group.entity';
import { Permission } from './entities/permission.entity';
import { UserGroup } from './entities/user-group.entity';
import { PermissionGroupHome } from './entities/permission-group-home.entity';
import { CreatePermissionGroupDto, UpdatePermissionGroupDto, AddPermissionsToGroupDto } from './dto/permission-group.dto';
import { UpdatePermissionGroupHomeDto } from './dto/permission-group-home.dto';
import { PaginationDto, Order } from '../../common/dto/pagination.dto';
import { PaginatedResult } from '../../common/interfaces/paginated-result.interface';
import { TypeORMQueryBuilder } from '../../common/utils/typeorm-query-builder';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class PermissionGroupsService {
    constructor(
        @InjectRepository(PermissionGroup)
        private readonly groupRepo: Repository<PermissionGroup>,
        @InjectRepository(Permission)
        private readonly permissionRepo: Repository<Permission>,
        @InjectRepository(UserGroup)
        private readonly userGroupRepo: Repository<UserGroup>,
        @InjectRepository(PermissionGroupHome)
        private readonly groupHomeRepo: Repository<PermissionGroupHome>,
        private readonly auditService: AuditService,
    ) { }

    async getGroupHomeConfigs(): Promise<PermissionGroupHome[]> {
        return this.groupHomeRepo.find({
            relations: ['group'],
            order: { priority: 'ASC' }
        });
    }

    async updateGroupHomeConfigs(dto: UpdatePermissionGroupHomeDto, userId: string, userName: string): Promise<void> {
        // Clear all and re-insert for simple synchronization of the list
        // Alternatively, update one by one. But usually a small list, sync is safer for priority maintenance.
        await this.groupHomeRepo.createQueryBuilder().delete().execute();

        if (dto.items && dto.items.length > 0) {
            const entities = dto.items.map(item => this.groupHomeRepo.create({
                groupId: item.groupId,
                homePath: item.homePath,
                priority: item.priority
            }));
            await this.groupHomeRepo.save(entities);
        }

        await this.auditService.registerEvent({
            operation: 'PERMISSION_GROUPS_HOME_UPDATED',
            user: { id: userId, name: userName },
            moduleName: 'permissions',
            detail: { items: dto.items },
        });
    }

    async create(dto: CreatePermissionGroupDto, userId: string, userName: string): Promise<PermissionGroup> {
        const existing = await this.groupRepo.findOne({ where: { name: dto.name } });
        if (existing) throw new ConflictException('Group name already exists');

        const group = this.groupRepo.create(dto);
        const saved = await this.groupRepo.save(group);

        await this.auditService.registerEvent({
            operation: 'PERMISSION_GROUP_CREATED',
            user: { id: userId, name: userName },
            moduleName: 'permissions',
            detail: { groupId: saved.id, name: saved.name },
        });

        return saved;
    }

    async findAll(paginationDto: PaginationDto): Promise<PaginatedResult<PermissionGroup>> {
        const { page = 1, limit = 10, sort, order = Order.ASC, q, filters } = paginationDto;
        const qb = this.groupRepo.createQueryBuilder('group');

        TypeORMQueryBuilder.applyFilters(qb, filters);

        if (q) {
            qb.andWhere('(group.name ILIKE :q OR group.description ILIKE :q)', { q: `%${q}%` });
        }

        if (sort) {
            qb.orderBy(`group.${sort}`, order);
        } else {
            qb.orderBy('group.name', 'ASC');
        }

        qb.skip((page - 1) * limit).take(limit);
        qb.leftJoinAndSelect('group.permissions', 'permissions');

        const [data, total] = await qb.getManyAndCount();

        return {
            data,
            meta: {
                total,
                page: Number(page),
                limit: Number(limit),
                lastPage: Math.ceil(total / limit),
            },
        };
    }

    async findOne(id: string): Promise<PermissionGroup> {
        const group = await this.groupRepo.findOne({
            where: { id },
            relations: ['permissions']
        });
        if (!group) throw new NotFoundException('Permission group not found');
        return group;
    }

    async update(id: string, dto: UpdatePermissionGroupDto, userId: string, userName: string): Promise<PermissionGroup> {
        const group = await this.findOne(id);

        if (dto.name && dto.name !== group.name) {
            const existing = await this.groupRepo.findOne({ where: { name: dto.name } });
            if (existing) throw new ConflictException('Group name already exists');
        }

        Object.assign(group, dto);
        const saved = await this.groupRepo.save(group);

        await this.auditService.registerEvent({
            operation: 'PERMISSION_GROUP_UPDATED',
            user: { id: userId, name: userName },
            moduleName: 'permissions',
            detail: { groupId: saved.id, changes: dto },
        });

        return saved;
    }

    async remove(id: string, userId: string, userName: string): Promise<void> {
        const group = await this.findOne(id);

        // Remove associations first (TypeORM cascade handles it if configured, but let's be explicit per contract "hard delete")
        await this.groupRepo.remove(group);

        await this.auditService.registerEvent({
            operation: 'PERMISSION_GROUP_REMOVED',
            user: { id: userId, name: userName },
            moduleName: 'permissions',
            detail: { groupId: id, name: group.name },
        });
    }

    async addPermissions(id: string, dto: AddPermissionsToGroupDto, userId: string, userName: string): Promise<PermissionGroup> {
        const group = await this.findOne(id);
        const permissions = await this.permissionRepo.find({
            where: { id: In(dto.permissionIds) }
        });

        if (permissions.length !== dto.permissionIds.length) {
            throw new BadRequestException('Some permission IDs are invalid');
        }

        // Merge existing with new, ensuring uniqueness
        const currentIds = group.permissions.map(p => p.id);
        const newOnes = permissions.filter(p => !currentIds.includes(p.id));

        group.permissions = [...group.permissions, ...newOnes];
        const saved = await this.groupRepo.save(group);

        await this.auditService.registerEvent({
            operation: 'PERMISSION_GROUP_PERMISSIONS_ADDED',
            user: { id: userId, name: userName },
            moduleName: 'permissions',
            detail: { groupId: id, addedIds: newOnes.map(p => p.id) },
        });

        return saved;
    }

    async removePermission(id: string, permissionId: string, userId: string, userName: string): Promise<PermissionGroup> {
        const group = await this.findOne(id);
        group.permissions = group.permissions.filter(p => p.id !== permissionId);
        const saved = await this.groupRepo.save(group);

        await this.auditService.registerEvent({
            operation: 'PERMISSION_GROUP_PERMISSION_REMOVED',
            user: { id: userId, name: userName },
            moduleName: 'permissions',
            detail: { groupId: id, removedId: permissionId },
        });

        return saved;
    }

    async assignGroupsToUser(targetUserId: string, groupIds: string[], adminId: string, adminName: string): Promise<void> {
        // PER CONTRACT: We herit permissions. We manage links N:N.

        // Clear existing? User said "Add group" / "Remove group", usually means management of the list.
        // Let's implement individual add/remove for better granularity or sync list.
        // The DTO AssignGroupsToUserDto handles a list.

        // Implementation: Sync list
        await this.userGroupRepo.delete({ userId: targetUserId });

        if (groupIds.length > 0) {
            const entities = groupIds.map(gid => this.userGroupRepo.create({
                userId: targetUserId,
                groupId: gid,
                assignedBy: adminId
            }));
            await this.userGroupRepo.save(entities);
        }

        await this.auditService.registerEvent({
            operation: 'USER_GROUPS_SYNCED',
            user: { id: adminId, name: adminName },
            moduleName: 'permissions',
            detail: { targetUserId, groupIds },
        });
    }

    async findGroupsByUser(userId: string): Promise<PermissionGroup[]> {
        const links = await this.userGroupRepo.find({
            where: { userId },
            relations: ['group']
        });
        return links.map(l => l.group);
    }
}
