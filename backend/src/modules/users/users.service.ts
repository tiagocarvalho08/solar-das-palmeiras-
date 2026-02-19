import { Injectable, NotFoundException, ConflictException, BadRequestException, forwardRef, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not } from 'typeorm';
import { User, UserStatus } from './user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { PaginationDto, Order } from '../../common/dto/pagination.dto';
import { PaginatedResult } from '../../common/interfaces/paginated-result.interface';
import { TypeORMQueryBuilder } from '../../common/utils/typeorm-query-builder';
import * as bcrypt from 'bcryptjs';
import { AuthService } from '../auth/auth.service';

import { OrganizationalUnitService } from '../organizational-unit/organizational-unit.service';
import { In } from 'typeorm';

@Injectable()
export class UsersService {
    constructor(
        @InjectRepository(User)
        private usersRepository: Repository<User>,
        @Inject(forwardRef(() => AuthService))
        private authService: AuthService,
        private readonly ouService: OrganizationalUnitService,
    ) { }

    // ... existing methods ...

    async findSubordinates(managerId: string, paginationDto: PaginationDto): Promise<PaginatedResult<User>> {
        const manager = await this.findOne(managerId);
        if (!manager.organizationalUnitId && (!manager.organizationalUnit || !manager.organizationalUnit.id)) {
            return { data: [], meta: { total: 0, page: 1, limit: 10, lastPage: 0 } };
        }

        const unitId = manager.organizationalUnitId || manager.organizationalUnit?.id;

        const unit = await this.ouService.findOne(unitId!);
        if (unit.managerId !== managerId) {
            // Returning empty for safety if not actual manager
            return { data: [], meta: { total: 0, page: 1, limit: 10, lastPage: 0 } };
        }

        const descendantIds = await this.ouService.findDescendantIds(unitId!);
        const allUnitIds = [unitId!, ...descendantIds];

        const { page = 1, limit = 10, sort, order = Order.ASC, q } = paginationDto;
        const skip = (page - 1) * limit;

        // Optimized logic: If no search query, show only last 5 users with permissions modified
        if (!q) {
            const rawIds = await this.usersRepository.query(`
                SELECT u.id 
                FROM users_users u
                INNER JOIN permissions_user_permissions up ON up.user_id = u.id
                WHERE u.organizational_unit_id = ANY($1)
                  AND u.id != $2
                GROUP BY u.id
                ORDER BY MAX(up.granted_at) DESC
                LIMIT 5
             `, [allUnitIds, managerId]);

            const ids = rawIds.map((r: any) => r.id);

            if (ids.length === 0) {
                // Fallback: If no permissions found, return empty or maybe first 5 users?
                // User request was specific about "last 5 who had permissions added".
                // If nobody has permissions, returning empty is correct per spec.
                return { data: [], meta: { total: 0, page: 1, limit: 5, lastPage: 1 } };
            }

            const qb = this.usersRepository.createQueryBuilder('user');
            qb.leftJoinAndSelect('user.organizationalUnit', 'unit');
            qb.leftJoinAndSelect('user.position', 'position');
            qb.whereInIds(ids);

            const users = await qb.getMany();

            // Sort users to match the 'recent' order from rawIds
            const sortedUsers = ids.map((id: string) => users.find(u => u.id === id)).filter((u: User | undefined) => u) as User[];

            return {
                data: sortedUsers,
                meta: {
                    total: sortedUsers.length,
                    page: 1,
                    limit: 5,
                    lastPage: 1
                }
            };
        }

        // Standard search behavior
        const qb = this.usersRepository.createQueryBuilder('user');
        qb.leftJoinAndSelect('user.organizationalUnit', 'unit');
        qb.leftJoinAndSelect('user.position', 'position');

        qb.where('user.organizationalUnitId IN (:...unitIds)', { unitIds: allUnitIds });
        qb.andWhere('user.id != :managerId', { managerId });

        if (q) {
            qb.andWhere(
                '(user.fullName ILIKE :q OR user.personalEmail ILIKE :q OR user.username ILIKE :qLike)',
                { q: `%${q}%`, qLike: `%${q}%` }
            );
        }

        if (sort) {
            qb.orderBy(`user.${sort}`, order);
        } else {
            qb.orderBy('user.fullName', 'ASC');
        }

        qb.skip(skip).take(limit);

        const [data, total] = await qb.getManyAndCount();

        return {
            data,
            meta: {
                total,
                page: Number(page),
                limit: Number(limit),
                lastPage: Math.ceil(total / limit)
            }
        };
    }

    private async hashPassword(password: string): Promise<string> {
        const salt = await bcrypt.genSalt(10);
        return bcrypt.hash(password, salt);
    }

    async create(createUserDto: CreateUserDto): Promise<User> {
        const { password, ...data } = createUserDto;

        const { isValid, errors } = await this.authService.validatePasswordComplexity(password);
        if (!isValid) {
            throw new BadRequestException(errors.join(', '));
        }

        const existing = await this.usersRepository.findOne({ where: { username: data.username } });
        if (existing) {
            throw new ConflictException('Username already exists');
        }

        const passwordHash = await this.hashPassword(password);

        // Standard save for most fields
        const user = this.usersRepository.create({
            ...data,
            passwordHash,
            passwordUpdatedAt: new Date(),
        });

        const savedUser = await this.usersRepository.save(user);

        // Explicitly update organizationalUnitId if present, bypassing insert: false
        if (data.organizationalUnitId) {
            await this.usersRepository.query(
                `UPDATE users_users SET organizational_unit_id = $1 WHERE id = $2`,
                [data.organizationalUnitId, savedUser.id]
            );
            savedUser.organizationalUnitId = data.organizationalUnitId;
        }

        return savedUser;
    }

    async findAll(paginationDto: PaginationDto): Promise<PaginatedResult<User>> {
        const { page = 1, limit = 10, sort, order = Order.ASC, q, filters } = paginationDto;
        const skip = (page - 1) * limit;

        const qb = this.usersRepository.createQueryBuilder('user');
        // Join with organizationalUnit to populate the text/name if needed in frontend
        qb.leftJoinAndSelect('user.organizationalUnit', 'unit');
        qb.leftJoinAndSelect('user.position', 'position');

        // Apply Advanced Filters (?field[eq]=val)
        TypeORMQueryBuilder.applyFilters(qb, filters);

        // Apply Simple Search (q)
        if (q) {
            qb.andWhere(
                '(user.fullName ILIKE :q OR user.personalEmail ILIKE :q OR user.username ILIKE :qLike)',
                { q: `%${q}%`, qLike: `%${q}%` }
            );
        }

        // Apply Sorting
        if (sort) {
            qb.orderBy(`user.${sort}`, order);
        } else {
            qb.orderBy('user.fullName', 'ASC');
        }

        qb.skip(skip).take(limit);

        const [data, total] = await qb.getManyAndCount();

        return {
            data,
            meta: {
                total,
                page: Number(page),
                limit: Number(limit),
                lastPage: Math.ceil(total / limit)
            }
        };
    }

    async findOneByUsernameWithPassword(username: string): Promise<User | null> {
        return this.usersRepository.createQueryBuilder('user')
            .addSelect('user.passwordHash')
            .addSelect('user.mfaSecret')
            .where('(user.username = :username OR user.personalEmail = :username OR user.corporateEmail = :username)', { username })
            .getOne();
    }

    async findByIdWithMfa(id: string): Promise<User | null> {
        return this.usersRepository.createQueryBuilder('user')
            .addSelect('user.mfaSecret')
            .where('user.id = :id', { id })
            .getOne();
    }

    async findOne(id: string): Promise<User> {
        const user = await this.usersRepository.findOne({
            where: { id },
            relations: ['organizationalUnit', 'position']
        });
        if (!user) throw new NotFoundException('User not found');
        return user;
    }

    async update(id: string, updateUserDto: UpdateUserDto): Promise<User> {
        const user = await this.findOne(id);

        if (updateUserDto.username && updateUserDto.username !== user.username) {
            const existing = await this.usersRepository.findOne({ where: { username: updateUserDto.username, id: Not(id) } });
            if (existing) throw new ConflictException('Username already exists');
        }

        const { password, organizationalUnitId, ...updateData } = updateUserDto;

        if (password) {
            const { isValid, errors } = await this.authService.validatePasswordComplexity(password);
            if (!isValid) {
                throw new BadRequestException(errors.join(', '));
            }
            user.passwordHash = await this.hashPassword(password);
            user.passwordUpdatedAt = new Date();
        }

        // Sanitize updateData
        delete (updateData as any).id;
        delete (updateData as any).createdAt;
        delete (updateData as any).updatedAt;
        delete (updateData as any).deletedAt;
        delete (updateData as any).organizationalUnit;

        Object.assign(user, updateData);
        user.updatedAt = new Date();
        await this.usersRepository.save(user);

        if (organizationalUnitId !== undefined) {
            const currentUnitId = user.organizationalUnit?.id || user.organizationalUnitId;
            if (currentUnitId && currentUnitId !== organizationalUnitId) {
                await this.usersRepository.query(
                    `UPDATE organizational_units_base SET manager_id = NULL WHERE id = $1 AND manager_id = $2`,
                    [currentUnitId, id]
                );
            }
            await this.usersRepository.query(
                `UPDATE users_users SET organizational_unit_id = $1 WHERE id = $2`,
                [organizationalUnitId, id]
            );
            user.organizationalUnitId = organizationalUnitId;
        }

        return this.findOne(id);
    }

    async updateStatus(id: string, status: UserStatus): Promise<User> {
        const user = await this.findOne(id);
        user.status = status;
        return this.usersRepository.save(user);
    }

    async changePassword(id: string, changePasswordDto: ChangePasswordDto): Promise<void> {
        const user = await this.findOne(id);
        const { isValid, errors } = await this.authService.validatePasswordComplexity(changePasswordDto.newPassword);
        if (!isValid) {
            throw new BadRequestException(errors.join(', '));
        }
        user.passwordHash = await this.hashPassword(changePasswordDto.newPassword);
        user.passwordUpdatedAt = new Date();
        user.forcePasswordReset = false;
        await this.usersRepository.save(user);
    }

    async enableMfa(userId: string, secret: string): Promise<void> {
        await this.usersRepository.update(userId, {
            mfaEnabled: true,
            mfaSecret: secret,
        });
    }

    async remove(id: string): Promise<void> {
        const user = await this.findOne(id);
        await this.usersRepository.remove(user);
    }
}
