import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './user.entity';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class UsersSeedService implements OnModuleInit {
    private readonly logger = new Logger(UsersSeedService.name);

    constructor(
        @InjectRepository(User)
        private readonly usersRepository: Repository<User>,
    ) { }

    async onModuleInit() {
        await this.seedAdminUser();
    }

    private async seedAdminUser() {
        try {
            const adminUsername = 'admin';
            const adminExists = await this.usersRepository.findOne({ where: { username: adminUsername } });

            if (adminExists) {
                this.logger.log('Admin user already exists. Skipping seed.');
                return;
            }

            this.logger.log('Admin user not found. Creating default admin user...');

            const password = process.env.ADMIN_PASSWORD || 'admin123';
            const salt = await bcrypt.genSalt(10);
            const passwordHash = await bcrypt.hash(password, salt);

            const adminUser = this.usersRepository.create({
                id: '00000000-0000-0000-0000-000000000001', // Fixed UUID for consistency
                fullName: 'Administrador do Sistema',
                preferredName: 'Admin',
                username: adminUsername,
                passwordHash: passwordHash,
                status: 'ACTIVE' as any,
                passwordUpdatedAt: new Date(),
                personalEmail: process.env.ADMIN_EMAIL || 'admin@eixo.com.br',
                primaryPhone: '0000000000',
                emailVerified: true,
                createdAt: new Date(),
                updatedAt: new Date(),
            });

            await this.usersRepository.save(adminUser);
            this.logger.log(`Admin user created successfully with username '${adminUsername}'.`);

        } catch (error) {
            this.logger.error('Failed to seed admin user', error);
        }
    }
}
