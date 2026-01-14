import { Injectable, NotFoundException, BadRequestException, Logger, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull, In, LessThan } from 'typeorm';
import { Permission } from './entities/permission.entity';
import { UserPermission } from './entities/user-permission.entity';
import { PermissionRequest, PermissionRequestStatus } from './entities/permission-request.entity';
import { PermissionSetting } from './entities/permission-setting.entity';
import { User } from '../users/user.entity';
import { OrganizationalUnitService } from '../organizational-unit/organizational-unit.service';
import { UsersService } from '../users/users.service';
import { NotificationsService } from '../notifications/notifications.service';
import { AuditService } from '../audit/audit.service';
import { PaginationDto, Order } from '../../common/dto/pagination.dto';
import { PaginatedResult } from '../../common/interfaces/paginated-result.interface';
import { TypeORMQueryBuilder } from '../../common/utils/typeorm-query-builder';
import { Cron, CronExpression } from '@nestjs/schedule';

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
        private readonly ouService: OrganizationalUnitService,
        private readonly usersService: UsersService,
        private readonly notificationsService: NotificationsService,
        private readonly auditService: AuditService,
    ) { }

    // --- Permissions Management ---

    async findAll(paginationDto: PaginationDto): Promise<PaginatedResult<Permission>> {
        const { page = 1, limit = 10, q, filters, sort, order = Order.ASC } = paginationDto;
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
        return this.userPermissionRepo.find({
            where: { userId },
            relations: ['permission'],
            order: { grantedAt: 'DESC' }
        });
    }

    // --- Requests Flow ---

    async requestPermission(userId: string, permissionId: string, justification?: string, expiresAt?: Date): Promise<PermissionRequest> {
        const user = await this.usersService.findOne(userId);
        const permission = await this.permissionRepo.findOne({ where: { id: permissionId } });
        if (!permission) throw new NotFoundException('Permission not found');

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

        const request = this.requestRepo.create({
            userId,
            permissionId,
            justification: justification || null,
            requestedExpiresAt: expiresAt || null,
            approverUserId: approverId || null,
            status: PermissionRequestStatus.PENDING,
        });

        const savedRequest = await this.requestRepo.save(request);

        // Audit
        await this.auditService.registerEvent({
            operation: 'PERMISSION_REQUESTED',
            user: { id: userId, name: user.fullName },
            moduleName: 'permissions',
            detail: { requestId: savedRequest.id, permissionId },
        });

        // Notify Approver
        if (approverId) {
            await this.notificationsService.create({
                title: 'Nova Solicitação de Permissão',
                message: `O colaborador ${user.fullName} solicitou a permissão ${permission.name}.`,
                userId: approverId,
            });
        }

        return savedRequest;
    }

    async approveRequest(requestId: string, approverId: string): Promise<UserPermission> {
        const request = await this.requestRepo.findOne({
            where: { id: requestId },
            relations: ['user', 'permission']
        });

        if (!request) throw new NotFoundException('Request not found');
        if (request.status !== PermissionRequestStatus.PENDING) throw new BadRequestException('Request is not pending');

        // Logic check: approach to hierarchy
        // In some cases we might allow system admin to approve anything.
        // But per requirement, it's specific.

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
                expiresAt: request.requestedExpiresAt,
                grantedByUserId: approverId,
            });
        } else {
            userPerm.grantedAt = new Date();
            userPerm.expiresAt = request.requestedExpiresAt;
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
        const permission = await this.permissionRepo.findOne({ where: { id: oldRequest.permissionId } });
        newRequest.approverUserId = await this.getApproverForUser(oldRequest.userId, permission!);

        const savedRequest = await this.requestRepo.save(newRequest);

        // Audit
        await this.auditService.registerEvent({
            operation: 'PERMISSION_RESUBMITTED',
            user: { id: oldRequest.userId },
            moduleName: 'permissions',
            detail: { oldRequestId: requestId, newRequestId: savedRequest.id },
        });

        return savedRequest;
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
            where: { approverUserId: approverId, status: PermissionRequestStatus.PENDING },
            relations: ['user', 'permission']
        });
    }

    // --- Expìration Cron Logic ---

    @Cron(CronExpression.EVERY_MINUTE)
    async processExpirations() {
        const now = new Date();

        // Revoke expired permissions
        const expiredPerms = await this.userPermissionRepo.createQueryBuilder('up')
            .where('up.expires_at IS NOT NULL AND up.expires_at < :now', { now })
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
}
