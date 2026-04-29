/** Última modificação: 2026-04-29 15:50 */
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
    ) {
        this.usersRepository.query(`ALTER TABLE users_users ADD COLUMN IF NOT EXISTS address_id uuid`).catch(e => {
            console.error('Erro ao criar coluna address_id no construtor:', e.message);
        });
    }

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

        // Standard search and listing behavior
        const qb = this.usersRepository.createQueryBuilder('user');
        qb.leftJoinAndSelect('user.organizationalUnit', 'unit');
        qb.leftJoinAndSelect('user.position', 'position');

        qb.where('user.organizational_unit_id IN (:...unitIds)', { unitIds: allUnitIds });
        qb.andWhere('user.id != :managerId', { managerId });

        if (q) {
            qb.andWhere(
                '(user.fullName ILIKE :q OR user.personalEmail ILIKE :q OR user.username ILIKE :qLike OR user.employee_code ILIKE :qLike)',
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
                '(user.fullName ILIKE :q OR user.personalEmail ILIKE :q OR user.username ILIKE :qLike OR user.employee_code ILIKE :qLike)',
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
            .select('user')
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

        // Buscar endereço via SQL associado diretamente ao User
        const addressResult = await this.usersRepository.query(
            `SELECT a.numero, a.complemento, a.apelido, am.cep, am.logradouro, am.bairro, am.cidade, am.estado
             FROM users_users u
             INNER JOIN addresses a ON a.id = u.address_id
             INNER JOIN address_master am ON am.id = a.address_master_id
             WHERE u.id = $1
             LIMIT 1`,
            [id]
        );

        if (addressResult && addressResult.length > 0) {
            (user as any).address = addressResult[0];
        }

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

        // Se houver endereço no payload, salvar
        const address = (updateUserDto as any).address;
        if (address && address.cep) {
            const normalizedCep = address.cep.replace(/\D/g, '');
            
            let master = await this.usersRepository.query(
                `SELECT id FROM address_master WHERE cep = $1 AND ativo = true LIMIT 1`,
                [normalizedCep]
            );
            
            let masterId = master && master.length > 0 ? master[0].id : null;
            
            if (!masterId) {
                const newMaster = await this.usersRepository.query(
                    `INSERT INTO address_master (id, cep, logradouro, bairro, cidade, estado, pais, origem, ativo, created_at, updated_at)
                     VALUES (gen_random_uuid(), $1, $2, $3, $4, $5, 'Brasil', 'AdminUpdate', true, NOW(), NOW())
                     RETURNING id`,
                    [normalizedCep, address.logradouro, address.bairro, address.cidade, address.estado]
                );
                masterId = newMaster[0].id;
            }
            
            const newAddress = await this.usersRepository.query(
                `INSERT INTO addresses (id, address_master_id, numero, complemento, apelido, ativo, created_at, updated_at)
                 VALUES (gen_random_uuid(), $1, $2, $3, 'Principal', true, NOW(), NOW())
                 RETURNING id`,
                [masterId, address.numero || 'S/N', address.complemento || null]
            );
            const addressId = newAddress[0].id;
            
            await this.usersRepository.query(
                `UPDATE users_users SET address_id = $1 WHERE id = $2`,
                [addressId, id]
            );
        }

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

    async setPasswordChangeToken(userId: string, token: string, expires: Date): Promise<void> {
        await this.usersRepository.update(userId, {
            passwordChangeToken: token,
            passwordChangeTokenExpires: expires,
        });
    }

    async findOneWithPasswordToken(id: string): Promise<User | null> {
        return this.usersRepository.createQueryBuilder('user')
            .addSelect('user.passwordChangeToken')
            .addSelect('user.passwordChangeTokenExpires')
            .where('user.id = :id', { id })
            .getOne();
    }

    async clearPasswordChangeToken(userId: string): Promise<void> {
        await this.usersRepository.update(userId, {
            passwordChangeToken: null as any,
            passwordChangeTokenExpires: null as any,
        });
    }

    async remove(id: string): Promise<void> {
        const user = await this.findOne(id);
        await this.usersRepository.remove(user);
    }
}
