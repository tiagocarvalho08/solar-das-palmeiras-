import { Injectable, NotFoundException, BadRequestException, Logger, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, In, LessThan } from 'typeorm';
import { Permission } from './entities/permission.entity';
import { UserPermission } from './entities/user-permission.entity';
import { PermissionRequest, PermissionRequestStatus } from './entities/permission-request.entity';
import { PermissionSetting } from './entities/permission-setting.entity';
import { UserGroup } from './entities/user-group.entity';
import { User } from '../users/user.entity';
import { PermissionGroupHome } from './entities/permission-group-home.entity';
import { OrganizationalUnitService } from '../organizational-unit/organizational-unit.service';
import { UsersService } from '../users/users.service';
import { NotificationsService } from '../notifications/notifications.service';
import { AuditService } from '../audit/audit.service';
import { PaginationDto, Order } from '../../common/dto/pagination.dto';
import { PaginatedResult } from '../../common/interfaces/paginated-result.interface';
import { TypeORMQueryBuilder } from '../../common/utils/typeorm-query-builder';
import { Cron, CronExpression } from '@nestjs/schedule';
import { UpdatePermissionGroupHomeDto } from './dto/permission-group-home.dto';

@Injectable()
export class PermissionsService {
    private readonly logger = new Logger(PermissionsService.name);

    constructor(
        @InjectRepository(Permission)
        private readonly permissionRepo: Repository<Permission>,
        @InjectRepository(UserPermission)
        private readonly userPermissionRepo: Repository<UserPermission>,
        @InjectRepository(PermissionRequest)
        private readonly requestRepo: Repository<PermissionRequest>,
        @InjectRepository(PermissionSetting)
        private readonly settingRepo: Repository<PermissionSetting>,
        @InjectRepository(UserGroup)
        private readonly userGroupRepo: Repository<UserGroup>,
        @InjectRepository(PermissionGroupHome)
        private readonly groupHomeRepo: Repository<PermissionGroupHome>,
        private readonly ouService: OrganizationalUnitService,
        private readonly usersService: UsersService,
        private readonly notificationsService: NotificationsService,
        private readonly auditService: AuditService,
    ) { }

    // --- Permissions Management ---

    async findAll(paginationDto: PaginationDto): Promise<PaginatedResult<Permission>> {
        const limit = paginationDto.limit || 10;
        const { page = 1, q, filters, sort, order = Order.ASC } = paginationDto;
        const qb = this.permissionRepo.createQueryBuilder('permission');

        TypeORMQueryBuilder.applyFilters(qb, filters);

        if (q) {
            qb.andWhere('(permission.name ILIKE :q OR permission.id ILIKE :q OR permission.description ILIKE :q)', { q: `%${q}%` });
        }

        if (sort) {
            qb.orderBy(`permission.${sort}`, order);
        } else {
            qb.orderBy('permission.id', 'ASC');
        }

        // Governance: Only show active permissions
        qb.andWhere('permission.endDate IS NULL');

        qb.skip((page - 1) * limit).take(limit);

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

    async findActiveByUser(userId: string): Promise<UserPermission[]> {
        // 1. Get Direct Permissions
        const directPermissions = await this.userPermissionRepo.find({
            where: {
                userId,
                permission: { endDate: IsNull() }
            },
            relations: ['permission'],
            order: { grantedAt: 'DESC' }
        });

        // 2. Get Permissions from Groups
        const userGroups = await this.userGroupRepo.find({
            where: { userId },
            relations: ['group', 'group.permissions']
        });

        const groupPermissionsRaw: any[] = [];
        const seenIds = new Set(directPermissions.map(p => p.permissionId));

        for (const ug of userGroups) {
            if (ug.group && ug.group.status === 'ACTIVE' && ug.group.permissions) {
                for (const perm of ug.group.permissions) {
                    if (perm.endDate === null && !seenIds.has(perm.id)) {
                        seenIds.add(perm.id);
                        // Map to a fake UserPermission object so Guard doesn't break
                        groupPermissionsRaw.push({
                            userId,
                            permissionId: perm.id,
                            permission: perm,
                            grantedAt: ug.assignedAt,
                            isFromGroup: true,
                            groupName: ug.group.name
                        } as any);
                    }
                }
            }
        }

        return [...directPermissions, ...groupPermissionsRaw];
    }

    async syncPermissions(moduleKey: string, permissions: { id: string, name: string, description: string }[]) {
        const incomingIds = permissions.map(p => p.id);

        // 1. Marcar como excluídas as que não vieram no manifesto mas pertencem ao módulo
        const currentActive = await this.permissionRepo.find({
            where: { module: moduleKey, endDate: IsNull() }
        });

        for (const active of currentActive) {
            if (!incomingIds.includes(active.id)) {
                this.logger.log(`Soft deleting obsolete permission: ${active.id}`);
                active.endDate = new Date();
                await this.permissionRepo.save(active);
            }
        }

        // 2. Criar ou reativar/atualizar as vindas no manifesto
        for (const p of permissions) {
            const exists = await this.permissionRepo.findOne({ where: { id: p.id } });
            if (!exists) {
                this.logger.log(`Creating new permission: ${p.id}`);
                const perm = this.permissionRepo.create({
                    id: p.id,
                    module: moduleKey,
                    name: p.name,
                    description: p.description,
                    isSensitive: false,
                    endDate: null
                });
                await this.permissionRepo.save(perm);
            } else {
                let changed = false;
                if (exists.endDate !== null) {
                    this.logger.log(`Reactive permission: ${p.id}`);
                    exists.endDate = null;
                    changed = true;
                }
                if (exists.description !== p.description || exists.name !== p.name) {
                    exists.description = p.description;
                    exists.name = p.name;
                    changed = true;
                }
                if (changed) {
                    await this.permissionRepo.save(exists);
                }
            }
        }
    }

    // --- Requests Flow ---

    async requestPermission(userId: string, permissionId: string, justification?: string, expiresAt?: Date): Promise<PermissionRequest> {
        const user = await this.usersService.findOne(userId);
        const permission = await this.permissionRepo.findOne({
            where: { id: permissionId, endDate: IsNull() }
        });
        if (!permission) throw new NotFoundException('Permission not found or inactive');

        // Check if already has active permission
        const existing = await this.userPermissionRepo.findOne({
            where: { userId, permissionId }
        });
        if (existing) {
            if (!existing.expiresAt || existing.expiresAt > new Date()) {
                throw new BadRequestException('User already has this active permission');
            }
        }

        // Determine Approver
        // Check Allowed Positions
        if (permission.allowedPositions && permission.allowedPositions.length > 0) {
            const allowedIds = permission.allowedPositions.map(p => typeof p === 'string' ? p : (p as any).id);
            if (!user.positionId || !allowedIds.includes(user.positionId)) {
                throw new BadRequestException('Your position is not allowed to request this permission');
            }
        }

        const approverId = await this.getApproverForUser(userId, permission);

        // Critical Logic: Check for Root Manager Auto-Approval
        let status = PermissionRequestStatus.PENDING;

        // If no approver found, check if it's because the user is the Root Manager
        if (!approverId) {
            const isRoot = await this.isRootManager(userId);
            if (isRoot) {
                status = PermissionRequestStatus.APPROVED;
            }
        }

        const request = this.requestRepo.create({
            userId,
            permissionId,
            justification: justification || null,
            requestedExpiresAt: expiresAt || null,
            approverUserId: status === PermissionRequestStatus.APPROVED ? userId : (approverId || null), // Self-approve if root
            status: status,
        });

        const savedRequest = await this.requestRepo.save(request);

        // Audit
        await this.auditService.registerEvent({
            operation: status === PermissionRequestStatus.APPROVED ? 'PERMISSION_AUTO_APPROVED_ROOT' : 'PERMISSION_REQUESTED',
            user: { id: userId, name: user.fullName },
            moduleName: 'permissions',
            detail: { requestId: savedRequest.id, permissionId },
        });

        // Use appropriate flow based on status
        if (status === PermissionRequestStatus.APPROVED) {
            // Grant Permission Immediately
            await this.grantPermission(userId, permissionId, userId, expiresAt || undefined); // Helper method to avoid duplication

            // Notify Self
            await this.notificationsService.create({
                title: 'Permissão Auto-Aprovada',
                message: `Sua solicitação para ${permission.name} foi aprovada automaticamente (Gestor Raiz).`,
                userId: userId,
            });
        } else if (approverId) {
            // Notify Approver
            await this.notificationsService.create({
                title: 'Nova Solicitação de Permissão',
                message: `O colaborador ${user.fullName} solicitou a permissão ${permission.name}.`,
                userId: approverId,
            });

            // Notify Requester (Solicitante) - [NEW]
            await this.notificationsService.create({
                title: 'Solicitação Enviada',
                message: `Sua solicitação para ${permission.name} foi enviada para análise.`,
                userId: userId,
            });
        }

        return savedRequest;
    }

    // Extracted helper to reuse logic
    private async grantPermission(userId: string, permissionId: string, grantorId: string, expiresAt?: Date) {
        let userPerm = await this.userPermissionRepo.findOne({
            where: { userId, permissionId }
        });

        if (!userPerm) {
            userPerm = this.userPermissionRepo.create({
                userId,
                permissionId,
                grantedAt: new Date(),
                expiresAt: expiresAt || undefined,
                grantedByUserId: grantorId,
            });
        } else {
            userPerm.grantedAt = new Date();
            userPerm.expiresAt = expiresAt || null;
            userPerm.grantedByUserId = grantorId;
        }

        await this.userPermissionRepo.save(userPerm);
    }

    private async isRootManager(userId: string): Promise<boolean> {
        const user = await this.usersService.findOne(userId);
        const unitId = user.organizationalUnitId || user.organizationalUnit?.id;

        if (!unitId) return false;

        const unit = await this.ouService.findOne(unitId);
        // User is manager of current unit AND unit has no parent (Root)
        return unit.managerId === userId && !unit.parentId;
    }

    async approveRequest(requestId: string, approverId: string, expiresAt?: Date): Promise<UserPermission> {
        const request = await this.requestRepo.findOne({
            where: { id: requestId },
            relations: ['user', 'permission']
        });

        if (!request) throw new NotFoundException('Request not found');
        if (request.status !== PermissionRequestStatus.PENDING) throw new BadRequestException('Request is not pending');

        // Logic check: approach to hierarchy
        // In some cases we might allow system admin to approve anything.
        // But per requirement, it's specific.

        // Final expiration date: Approver's choice overrides request's preference
        const finalExpiresAt = expiresAt || request.requestedExpiresAt;

        request.status = PermissionRequestStatus.APPROVED;
        request.approverUserId = approverId;
        await this.requestRepo.save(request);

        // Grant Permission
        let userPerm = await this.userPermissionRepo.findOne({
            where: { userId: request.userId, permissionId: request.permissionId }
        });

        if (!userPerm) {
            userPerm = this.userPermissionRepo.create({
                userId: request.userId,
                permissionId: request.permissionId,
                grantedAt: new Date(),
                expiresAt: finalExpiresAt || undefined, // undefined for permanent (if column allows null)
                grantedByUserId: approverId,
            });
        } else {
            userPerm.grantedAt = new Date();
            userPerm.expiresAt = finalExpiresAt || null; // null/undefined handling depends on entity definition
            userPerm.grantedByUserId = approverId;
        }

        const savedPerm = await this.userPermissionRepo.save(userPerm);

        // Audit
        await this.auditService.registerEvent({
            operation: 'PERMISSION_APPROVED',
            user: { id: approverId },
            moduleName: 'permissions',
            detail: { requestId, userId: request.userId, permissionId: request.permissionId },
        });

        // Notify User
        await this.notificationsService.create({
            title: 'Permissão Aprovada',
            message: `Sua solicitação de acesso para ${request.permission.name} foi aprovada.`,
            userId: request.userId,
        });

        return savedPerm;
    }

    async denyRequest(requestId: string, approverId: string, reason: string): Promise<PermissionRequest> {
        if (!reason) throw new BadRequestException('Reason is mandatory for denial');

        const request = await this.requestRepo.findOne({
            where: { id: requestId },
            relations: ['user', 'permission']
        });

        if (!request) throw new NotFoundException('Request not found');
        if (request.status !== PermissionRequestStatus.PENDING) throw new BadRequestException('Request is not pending');

        request.status = PermissionRequestStatus.DENIED;
        request.approverUserId = approverId;
        request.denialReason = reason;

        const savedRequest = await this.requestRepo.save(request);

        // Audit
        await this.auditService.registerEvent({
            operation: 'PERMISSION_DENIED',
            user: { id: approverId },
            moduleName: 'permissions',
            detail: { requestId, userId: request.userId, reason },
        });

        // Notify User
        await this.notificationsService.create({
            title: 'Permissão Negada',
            message: `Sua solicitação para ${request.permission.name} foi negada. Motivo: ${reason}`,
            userId: request.userId,
        });

        return savedRequest;
    }

    async resubmitRequest(requestId: string, justification?: string, expiresAt?: Date): Promise<PermissionRequest> {
        const oldRequest = await this.requestRepo.findOne({
            where: { id: requestId },
            relations: ['user', 'permission']
        });

        if (!oldRequest) throw new NotFoundException('Original request not found');
        if (oldRequest.status !== PermissionRequestStatus.DENIED) {
            throw new BadRequestException('Only denied requests can be resubmitted');
        }

        // Create a NEW request (as per requirement: "Reenvio de solicitação deve gerar um novo registro no histórico")
        const newRequest = this.requestRepo.create({
            userId: oldRequest.userId,
            permissionId: oldRequest.permissionId,
            justification: justification || oldRequest.justification || null,
            requestedExpiresAt: expiresAt || oldRequest.requestedExpiresAt || null,
            approverUserId: oldRequest.approverUserId || null,
            status: PermissionRequestStatus.PENDING,
            isResubmission: true,
        });

        // Recalculate approver in case hierarchy changed
        const permission = await this.permissionRepo.findOne({
            where: { id: oldRequest.permissionId, endDate: IsNull() }
        });
        if (!permission) throw new BadRequestException('The requested permission is no longer available');
        newRequest.approverUserId = await this.getApproverForUser(oldRequest.userId, permission!);

        const savedRequest = await this.requestRepo.save(newRequest);

        // Audit
        await this.auditService.registerEvent({
            operation: 'PERMISSION_RESUBMITTED',
            user: { id: oldRequest.userId },
            moduleName: 'permissions',
            detail: { oldRequestId: requestId, newRequestId: savedRequest.id },
        });

        // Notify Approver (Gestor) - [NEW]
        if (newRequest.approverUserId && newRequest.approverUserId !== oldRequest.userId) {
            const user = await this.usersService.findOne(oldRequest.userId);
            await this.notificationsService.create({
                title: 'Nova Solicitação de Permissão (Reenvio)',
                message: `O colaborador ${user.fullName} reenviou a solicitação para a permissão ${permission!.name}.`,
                userId: newRequest.approverUserId,
            });
        }

        // Notify Requester (Solicitante) - [NEW]
        await this.notificationsService.create({
            title: 'Solicitação Reenviada',
            message: `Sua solicitação para ${permission!.name} foi reenviada para análise.`,
            userId: oldRequest.userId,
        });

        return savedRequest;
    }

    async getUserHome(userId: string): Promise<string | null> {
        const userGroups = await this.userGroupRepo.find({
            where: { userId },
            relations: ['group']
        });

        if (userGroups.length === 0) return null;

        const groupIds = userGroups.map(ug => ug.groupId);

        // Find custom home for these groups, ordered by priority (lower number = higher priority)
        const homeConfig = await this.groupHomeRepo.findOne({
            where: { groupId: In(groupIds) },
            order: { priority: 'ASC' }
        });

        return homeConfig ? homeConfig.homePath : null;
    }

    async getGroupHomeConfigs(): Promise<PermissionGroupHome[]> {
        return this.groupHomeRepo.find({
            relations: ['group'],
            order: { priority: 'ASC' }
        });
    }

    async saveGroupHomeConfigs(dto: UpdatePermissionGroupHomeDto): Promise<PermissionGroupHome[]> {
        // Clear all existing
        await this.groupHomeRepo.clear();

        // Create new ones
        const entities = dto.items.map(item => this.groupHomeRepo.create(item));
        return this.groupHomeRepo.save(entities);
    }

    // --- Helpers ---

    private async getApproverForUser(userId: string, permission: Permission): Promise<string | null> {
        const user = await this.usersService.findOne(userId);

        // Rule for Sensitive Permissions
        if (permission.isSensitive && permission.responsibleUnitId) {
            const unit = await this.ouService.findOne(permission.responsibleUnitId);
            if (unit.managerId) return unit.managerId;
            // If unit manager not found, fallback to hierarchy or throw?
            // User requested: "aprovação deve ser feita por gestor da unidade responsável pela permissão"
        }

        // Standard Hierarchy Logic
        let currentUnitId = user.organizationalUnitId;
        if (!currentUnitId) return null; // No hierarchy, no approval?

        const unit = await this.ouService.findOne(currentUnitId!);

        // "Se ele já for o gestor da unidade, o gestor dele é o gestor da unidade superior"
        if (unit.managerId === userId) {
            if (!unit.parentId) return null; // No superior unit, auto-approve
            const parentUnit = await this.ouService.findOne(unit.parentId);
            return parentUnit.managerId || null;
        }

        return unit.managerId || null;
    }

    async getPendingRequests(approverId: string): Promise<PermissionRequest[]> {
        return this.requestRepo.find({
            where: {
                approverUserId: approverId,
                status: PermissionRequestStatus.PENDING,
                permission: { endDate: IsNull() }
            },
            relations: ['user', 'permission']
        });
    }

    async findMyRequests(userId: string): Promise<PermissionRequest[]> {
        return this.requestRepo.find({
            where: {
                userId,
                permission: { endDate: IsNull() }
            },
            relations: ['permission'],
            order: { requestedAt: 'DESC' }
        });
    }

    // --- Expìration Cron Logic ---

    @Cron(CronExpression.EVERY_MINUTE)
    async processExpirations() {
        const now = new Date();

        // Revoke expired permissions
        const expiredPerms = await this.userPermissionRepo.createQueryBuilder('up')
            .where('up.expiresAt IS NOT NULL AND up.expiresAt < :now', { now })
            .getMany();

        for (const up of expiredPerms) {
            await this.userPermissionRepo.remove(up);

            // Audit
            await this.auditService.registerEvent({
                operation: 'PERMISSION_REVOKED_AUTO',
                user: { id: 'system' },
                moduleName: 'permissions',
                detail: { userId: up.userId, permissionId: up.permissionId },
            });

            // Notify User
            await this.notificationsService.create({
                title: 'Permissão Expirada',
                message: `Seu acesso temporário para a permissão ${up.permissionId} expirou.`,
                userId: up.userId,
            });
        }

        // Expire pending requests if deadline reached (based on settings)
        const timeoutSetting = await this.settingRepo.findOne({ where: { key: 'REQUEST_TIMEOUT_DAYS' } });
        const timeoutDays = timeoutSetting ? parseInt(timeoutSetting.value) : 7;

        const expirationDate = new Date();
        expirationDate.setDate(expirationDate.getDate() - timeoutDays);

        const staleRequests = await this.requestRepo.find({
            where: {
                status: PermissionRequestStatus.PENDING,
                createdAt: LessThan(expirationDate)
            }
        });

        for (const req of staleRequests) {
            req.status = PermissionRequestStatus.EXPIRED;
            await this.requestRepo.save(req);

            await this.auditService.registerEvent({
                operation: 'PERMISSION_REQUEST_EXPIRED',
                user: { id: 'system' },
                moduleName: 'permissions',
                detail: { requestId: req.id, userId: req.userId },
            });
        }
    }


    // --- Manager Actions ---

    async updateUserPermission(managerId: string, userId: string, permissionId: string, expiresAt: string): Promise<UserPermission> {
        // Validate Manager Authority
        await this.validateManagerAuthority(managerId, userId);

        const permission = await this.userPermissionRepo.findOne({ where: { userId, permissionId } });
        if (!permission) throw new NotFoundException('Permission not active for this user');

        const oldDate = permission.expiresAt;
        permission.expiresAt = expiresAt ? new Date(expiresAt) : null;
        const saved = await this.userPermissionRepo.save(permission);

        // Audit
        await this.auditService.registerEvent({
            operation: 'PERMISSION_UPDATED_BY_MANAGER',
            user: { id: managerId },
            moduleName: 'permissions',
            detail: { userId, permissionId, oldDate, newDate: permission.expiresAt }
        });

        // Notify
        await this.notificationsService.create({
            title: 'Permissão Atualizada',
            message: `A validade da sua permissão ${permissionId} foi alterada pelo seu gestor.`,
            userId
        });

        return saved;
    }

    async revokeUserPermission(managerId: string, userId: string, permissionId: string): Promise<void> {
        // Validate Manager Authority
        await this.validateManagerAuthority(managerId, userId);

        const permission = await this.userPermissionRepo.findOne({ where: { userId, permissionId } });
        if (!permission) throw new NotFoundException('Permission not active for this user');

        await this.userPermissionRepo.remove(permission);

        // Audit
        await this.auditService.registerEvent({
            operation: 'PERMISSION_REVOKED_BY_MANAGER',
            user: { id: managerId },
            moduleName: 'permissions',
            detail: { userId, permissionId }
        });

        // Notify
        await this.notificationsService.create({
            title: 'Permissão Removida',
            message: `Sua permissão ${permissionId} foi removida pelo seu gestor.`,
            userId
        });
    }

    async grantUserPermission(managerId: string, userId: string, permissionId: string, expiresAt?: string): Promise<UserPermission> {
        // Validate Manager Authority
        await this.validateManagerAuthority(managerId, userId);

        const permission = await this.permissionRepo.findOne({
            where: { id: permissionId, endDate: IsNull() }
        });
        if (!permission) throw new NotFoundException('Permission not found or inactive');

        await this.grantPermission(userId, permissionId, managerId, expiresAt ? new Date(expiresAt) : undefined);

        const savedPerm = await this.userPermissionRepo.findOne({
            where: { userId, permissionId },
            relations: ['permission']
        });

        // Audit
        await this.auditService.registerEvent({
            operation: 'PERMISSION_GRANTED_BY_MANAGER',
            user: { id: managerId },
            moduleName: 'permissions',
            detail: { userId, permissionId, expiresAt }
        });

        // Notify
        await this.notificationsService.create({
            title: 'Permissão Atribuída',
            message: `A permissão ${permission.name} foi atribuída a você diretamente pelo seu gestor.`,
            userId
        });

        return savedPerm!;
    }

    async revokeMyPermission(userId: string, permissionId: string): Promise<void> {
        const permission = await this.userPermissionRepo.findOne({ where: { userId, permissionId } });
        if (!permission) throw new NotFoundException('Permission not found');

        await this.userPermissionRepo.remove(permission);

        // Audit
        await this.auditService.registerEvent({
            operation: 'PERMISSION_REVOKED_BY_SELF',
            user: { id: userId },
            moduleName: 'permissions',
            detail: { permissionId }
        });

        // Notify (Confirmation)
        await this.notificationsService.create({
            title: 'Permissão Revogada',
            message: `Você revogou sua própria permissão: ${permissionId}.`,
            userId
        });
    }

    private async validateManagerAuthority(managerId: string, userId: string): Promise<void> {
        // User cannot manage themselves via this flow (optional rule, but safer)
        if (managerId === userId) throw new ForbiddenException('Cannot manage own permissions via this flow');

        const manager = await this.usersService.findOne(managerId);
        const user = await this.usersService.findOne(userId);

        if (!manager.organizationalUnitId && !manager.organizationalUnit?.id) throw new ForbiddenException('You need to be a manager of a unit');

        // Check if user is in hierarchy
        // Implementation: Check if user's unit is descendant of manager's unit
        const managerUnitId = (manager.organizationalUnitId || manager.organizationalUnit?.id)!;

        // Simply use OU Service to check descendant
        const descendants = await this.ouService.findDescendantIds(managerUnitId);
        const userUnitId = user.organizationalUnitId || user.organizationalUnit?.id;

        if (!userUnitId || (!descendants.includes(userUnitId as string) && userUnitId !== managerUnitId)) {
            // Check if userUnitId IS managerUnitId (direct report in same unit?)
            // Usually manager manages the unit they are IN.
            // If user is also in that unit, they are managed by manager.
            if (userUnitId !== managerUnitId) {
                throw new ForbiddenException('User is not in your hierarchy');
            }
        }

        // Double check: is manager actually the MANAGER of the unit?
        const managerUnit = await this.ouService.findOne(managerUnitId);
        if (managerUnit.managerId !== managerId) {
            throw new ForbiddenException('You are not the manager of your unit');
        }
    }
}
