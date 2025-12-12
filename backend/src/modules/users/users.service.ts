import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not } from 'typeorm';
import { User, UserStatus } from './user.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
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

        const user = this.usersRepository.create({
            ...data,
            passwordHash,
        });

        return this.usersRepository.save(user);
    }

    async findAll(query: any): Promise<{ data: User[]; total: number }> {
        const { q, status, organizationalUnitId, page = 1, limit = 10 } = query;
        const skip = (page - 1) * limit;

        const qb = this.usersRepository.createQueryBuilder('user');

        if (q) {
            qb.andWhere('(user.fullName ILIKE :q OR user.personalEmail ILIKE :q OR user.username ILIKE :q)', { q: `%${q}%` });
        }

        if (status) {
            qb.andWhere('user.status = :status', { status });
        }

        if (organizationalUnitId) {
            qb.andWhere('user.organizationalUnitId = :organizationalUnitId', { organizationalUnitId });
        }

        qb.skip(skip).take(limit);
        qb.orderBy('user.fullName', 'ASC');

        const [data, total] = await qb.getManyAndCount();

        return { data, total };
    }

    async findOne(id: string): Promise<User> {
        const user = await this.usersRepository.findOne({ where: { id } });
        if (!user) throw new NotFoundException('User not found');
        return user;
    }

    async update(id: string, updateUserDto: UpdateUserDto): Promise<User> {
        const user = await this.findOne(id);

        if (updateUserDto.username && updateUserDto.username !== user.username) {
            const existing = await this.usersRepository.findOne({ where: { username: updateUserDto.username, id: Not(id) } });
            if (existing) throw new ConflictException('Username already exists');
        }

        const { password, ...updateData } = updateUserDto;

        if (password) {
            user.passwordHash = this.hashPassword(password);
        }

        Object.assign(user, updateData);
        return this.usersRepository.save(user);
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
