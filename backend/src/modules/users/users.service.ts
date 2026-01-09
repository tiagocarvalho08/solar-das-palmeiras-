import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not } from 'typeorm';
import { User, UserStatus } from './user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { PaginationDto, Order } from '../../common/dto/pagination.dto';
import { PaginatedResult } from '../../common/interfaces/paginated-result.interface';
import { TypeORMQueryBuilder } from '../../common/utils/typeorm-query-builder';
import * as crypto from 'crypto';

@Injectable()
export class UsersService {
    constructor(
        @InjectRepository(User)
        private usersRepository: Repository<User>,
    ) { }

    private hashPassword(password: string): string {
        // Simple hash for demonstration/dev. In prod use bcrypt/argon2.
        // Assuming current requirement allows simple hash or we can use Node crypto
        return crypto.createHash('sha256').update(password).digest('hex');
    }

    async create(createUserDto: CreateUserDto): Promise<User> {
        const { password, ...data } = createUserDto;

        const existing = await this.usersRepository.findOne({ where: { username: data.username } });
        if (existing) {
            throw new ConflictException('Username already exists');
        }

        const passwordHash = this.hashPassword(password);

        // Standard save for most fields
        const user = this.usersRepository.create({
            ...data,
            passwordHash,
        });

        const savedUser = await this.usersRepository.save(user);

        // Explicitly update organizationalUnitId if present, bypassing insert: false
        if (data.organizationalUnitId) {
            await this.usersRepository.query(
                `UPDATE users SET organizational_unit_id = $1 WHERE id = $2`,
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
            // Secure check for sort field validity could be added here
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

    async findOne(id: string): Promise<User> {
        // Load relation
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

        console.log('Update Request - organizationalUnitId:', organizationalUnitId);

        if (password) {
            user.passwordHash = this.hashPassword(password);
        }

        // Sanitize updateData
        delete (updateData as any).id;
        delete (updateData as any).createdAt;
        delete (updateData as any).updatedAt;
        delete (updateData as any).deletedAt;
        delete (updateData as any).organizationalUnit;

        // Check for actual changes to avoid empty update error
        let hasChanges = !!password;
        if (!hasChanges) {
            for (const key of Object.keys(updateData)) {
                if (user[key] !== updateData[key]) {
                    hasChanges = true;
                    // Verify if this key is actually a column or relation in the entity to avoid false positives?
                    // For now, reliance on DTO filtering should be enough, but extra safety:
                    console.log(`Detecting change in key: ${key}. Old: ${user[key]}, New: ${updateData[key]}`);
                    break;
                }
            }
        }

        if (hasChanges) {
            console.log('Applying changes to user entity...');
            Object.assign(user, updateData);
            // Force update timestamp to ensure TypeORM has at least one column to update
            // This prevents "UpdateValuesMissingError" if only relations or non-column fields are in updateData
            user.updatedAt = new Date();
            try {
                await this.usersRepository.save(user);
                console.log('User entity saved successfully.');
            } catch (error) {
                console.error('Error saving user entity:', error);
                throw error;
            }
        } else {
            console.log('No changes detected for user entity save.');
        }

        // Handle Unit Update
        if (organizationalUnitId !== undefined) {
            const currentUnitId = user.organizationalUnit?.id || user.organizationalUnitId;

            // If unit is changing, and user was linked to a unit
            if (currentUnitId && currentUnitId !== organizationalUnitId) {
                // Remove as manager from OLD unit if they were the manager
                // We use a safe query that only updates IF they are the manager
                await this.usersRepository.query(
                    `UPDATE organizational_units SET manager_id = NULL WHERE id = $1 AND manager_id = $2`,
                    [currentUnitId, id]
                );
            }

            // Update user's unit
            await this.usersRepository.query(
                `UPDATE users SET organizational_unit_id = $1 WHERE id = $2`,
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
        // Note: For real auth, verified currentPassword here.
        user.passwordHash = this.hashPassword(changePasswordDto.newPassword);
        user.forcePasswordReset = false;
        await this.usersRepository.save(user);
    }

    async remove(id: string): Promise<void> {
        const user = await this.findOne(id);
        await this.usersRepository.remove(user);
    }
}
