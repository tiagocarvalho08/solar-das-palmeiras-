import { Injectable, OnModuleInit, NotFoundException, BadRequestException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Notification, NotificationType } from './notification.entity';
import { ConfigurationService } from '../configuration/configuration.service';
import { UsersService } from '../users/users.service';
import { OrganizationalUnitService } from '../organizational-unit/organizational-unit.service';
import csv from 'csv-parser';
import { Readable } from 'stream';

import { ApiProperty } from '@nestjs/swagger';
import { PaginationDto, Order } from '../../common/dto/pagination.dto';
import { PaginatedResult } from '../../common/interfaces/paginated-result.interface';
import { TypeORMQueryBuilder } from '../../common/utils/typeorm-query-builder';

export class CreateNotificationDto {
    @ApiProperty({ description: 'Título da notificação' })
    title: string;
    @ApiProperty({ description: 'Corpo da mensagem' })
    message: string;
    @ApiProperty({ description: 'Tipo da notificação', enum: NotificationType, required: false })
    type?: NotificationType;
    @ApiProperty({ description: 'ID do usuário destinatário', required: false })
    userId?: string;
}

export class SendNotificationDto {
    @ApiProperty({ description: 'Tipo de alvo', enum: ['USER', 'OU', 'CSV'] })
    targetType: 'USER' | 'OU' | 'CSV';
    @ApiProperty({ description: 'ID do alvo (User ou OU)', required: false })
    targetId?: string; // userId or ouId
    @ApiProperty({ description: 'Recurso recursivo para OU (árvore)', required: false })
    recursive?: boolean; // for OU
    @ApiProperty({ description: 'Título da notificação' })
    title: string;
    @ApiProperty({ description: 'Corpo da mensagem' })
    message: string;
    @ApiProperty({ description: 'Tipo da notificação', enum: NotificationType, required: false })
    type?: NotificationType;
    @ApiProperty({ type: 'string', format: 'binary', description: 'Arquivo CSV para envio em massa', required: false })
    file?: any;
}

@Injectable()
export class NotificationsService implements OnModuleInit {
    private readonly logger = new Logger(NotificationsService.name);

    constructor(
        @InjectRepository(Notification)
        private notificationRepo: Repository<Notification>,
        private configService: ConfigurationService,
        private usersService: UsersService,
        private ouService: OrganizationalUnitService,
    ) { }

    onModuleInit() {
        this.configService.registerModule({
            key: 'notifications',
            labelI18nKey: 'notifications:moduleName',
            items: [
                {
                    key: 'latestCount',
                    labelI18nKey: 'notifications:config.latestCount',
                    type: 'number',
                    defaultValue: '5',
                }
            ]
        });
    }

    async create(dto: CreateNotificationDto): Promise<Notification> {
        const notification = this.notificationRepo.create({
            ...dto,
            type: dto.type || NotificationType.INFO,
        });
        return this.notificationRepo.save(notification);
    }

    async send(dto: SendNotificationDto, file?: any): Promise<any> {
        const { targetType, targetId, recursive, title, message, type } = dto;
        const notificationType = type || NotificationType.INFO;

        let userIds: string[] = [];
        let errors: any[] = [];
        let details: { email: string, status: string }[] = [];

        if (targetType === 'USER') {
            if (!targetId) throw new BadRequestException('Target ID required for USER');
            const user = await this.usersService.findOne(targetId);
            userIds = [user.id];
        } else if (targetType === 'OU') {
            if (!targetId) throw new BadRequestException('Target ID required for OU');

            // Get OUs
            let ouIds = [targetId];
            if (recursive) {
                // Fetch full tree and find descendants
                // Note: For efficiency in large sets, we should use a closure table or specific query.
                // Reusing simple tree traversal for MVP.
                const allOus = await this.ouService.getTree(); // This is expensive, optimizations needed for prod

                const flatten = (nodes: any[], parentId: string): string[] => {
                    let acc: string[] = [];
                    nodes.forEach(node => {
                        if (node.id === parentId || acc.length > 0) {
                            // This logic is tricky with the current getTree implementation which returns roots.
                            // Better approach: fetch all flats and filter.
                        }
                    });
                    // Re-fetching flat list locally to avoid complexity with getTree return type
                    return [];
                };

                // Fallback: Fetch all flat and filter in memory
                const allFlat = await this.ouService.findAll({ page: 1, limit: 10000 });
                const findDescendants = (parentId: string): string[] => {
                    const children = allFlat.data.filter(ou => {
                        const pId = ou.parentId || (ou.parent ? ou.parent.id : null);
                        return pId === parentId;
                    });
                    let result = children.map(c => c.id);
                    children.forEach(c => {
                        result = [...result, ...findDescendants(c.id)];
                    });
                    return result;
                };
                ouIds = [targetId, ...findDescendants(targetId)];
            }

            // Find users in these OUs
            const users = await this.usersService.findAll({ limit: 10000 }); // Naive find all, should filter by OU in DB
            // Filtering in memory cause UsersService.findAll implementation is limited for OR filtering multiple OUs
            // Better: Update UsersService to accept ouId array.
            // For MVP: Filter in memory.
            userIds = users.data
                .filter(u => u.organizationalUnitId && ouIds.includes(u.organizationalUnitId))
                .map(u => u.id);

        } else if (targetType === 'CSV') {
            if (!file) throw new BadRequestException('CSV file required');
            if (!file) throw new BadRequestException('CSV file required');

            const rawResults = await this.parseCsv(file);

            if (rawResults.length > 0) {
                // Smart detection of email column
                let emailColIndex = -1;
                let startIndex = 0;
                const firstRow = rawResults[0]; // e.g. { '0': 'email', '1': 'name' } or { '0': 'u@g.com' }

                // Check for 'email' header
                const headerEntry = Object.entries(firstRow).find(([_, val]) => String(val).toLowerCase().trim() === 'email');
                if (headerEntry) {
                    emailColIndex = parseInt(headerEntry[0]);
                    startIndex = 1; // Skip header
                } else {
                    // No 'email' header found. Check if first cell looks like an email
                    const firstCell = firstRow['0'];
                    if (firstCell && String(firstCell).includes('@')) {
                        emailColIndex = 0;
                        startIndex = 0; // Headerless, start from row 0
                    } else {
                        // Fallback: Assume column 0 is email but skip first row (unknown header)
                        // Or should we fail? Let's default to column 0, start index 0 to be aggressive?
                        // No, safest for valid CSVs with weird headers is to complain, but for this user (single col), col 0 is best.
                        // Let's assume col 0, row 0 if it's single column?
                        // Let's just default to col 0, row 1 if it doesn't look like an email.
                        emailColIndex = 0;
                        startIndex = 1;
                    }
                }

                // Validate emails
                const allUsers = await this.usersService.findAll({ limit: 10000 });

                for (let i = startIndex; i < rawResults.length; i++) {
                    const row = rawResults[i];
                    const email = String(row[emailColIndex] || '').trim();

                    if (!email) continue;

                    const user = allUsers.data.find(u => u.personalEmail === email || u.username === email);
                    if (user) {
                        userIds.push(user.id);
                        details.push({ email, status: 'SUCCESS' });
                    } else {
                        errors.push({ email, reason: 'User not found' });
                        details.push({ email, status: 'NOT FOUND' });
                    }
                }
            }
        }

        // Send notifications
        // Bulk insert for performance
        const notifications = userIds.map(userId => this.notificationRepo.create({
            title,
            message,
            type: notificationType,
            userId,
        }));

        if (notifications.length > 0) {
            await this.notificationRepo.save(notifications);
        }

        return {
            successCount: notifications.length,
            errors,
            details
        };
    }

    private async parseCsv(file: any): Promise<any[]> {
        const results: any[] = [];
        return new Promise((resolve, reject) => {
            const stream = Readable.from(file.buffer);
            stream
                .pipe(csv({ separator: ';', headers: false }))
                .on('data', (data) => {
                    // Normalize keys if needed or handle mixed separators?
                    // basic csv-parser might not auto-detect. 
                    // Let's try to be smart or just enforce one. 
                    // If the user said "created a csv", it might be Excel default (semicolon).

                    // Actually, let's look at the keys to fail safe.
                    // If we use separator: ';' and it was comma, we get one key with commas.
                    // Ideally we should peek but stream makes it hard.
                    // Let's try generic approach: treat as comma first? No, user issue strongly implies failure.
                    // Let's try semicolon since that's the likely culprit for "0 rows" (if headers don't match or single column).

                    // ACTUALLY: common issue is keys having whitespace or different casing.
                    // But since we saw 0 SUCCESS and presumably 0 ERRORS (user said summary said nothing), 
                    // it implies loop didn't run or didn't match.
                    results.push(data);
                })
                .on('end', () => resolve(results))
                .on('error', (error) => reject(error));
        });
    }

    async findAll(paginationDto: PaginationDto, userId?: string): Promise<PaginatedResult<Notification>> {
        const { page = 1, limit = 10, q, filters, sort, order = Order.DESC } = paginationDto;

        const query = this.notificationRepo.createQueryBuilder('notification');

        // Apply automatic filters
        TypeORMQueryBuilder.applyFilters(query, filters);

        // Security override: if userId is provided (system/context level), force it.
        // Or if it is passed in filters, we rely on filter?
        // Usually userId comes from Auth Context (passed as arg here).
        if (userId) {
            query.andWhere('(notification.userId = :userId OR notification.userId IS NULL)', { userId });
        } else if (filters?.userId) {
            // Admin filtering by user?
            query.andWhere('(notification.userId = :userId OR notification.userId IS NULL)', { userId: filters.userId });
        }

        if (q) {
            query.andWhere('(notification.title ILIKE :q OR notification.message ILIKE :q)', { q: `%${q}%` });
        }

        if (sort) {
            query.orderBy(`notification.${sort}`, order);
        } else {
            query.orderBy('notification.createdAt', 'DESC');
        }

        query.skip((page - 1) * limit)
            .take(limit);

        const [data, total] = await query.getManyAndCount();

        return {
            data,
            meta: {
                total,
                page: Number(page),
                limit: Number(limit),
                lastPage: Math.ceil(total / limit),
            }
        };
    }

    async getUnreadCount(userId?: string): Promise<number> {
        const query = this.notificationRepo.createQueryBuilder('notification')
            .where('notification.read = :read', { read: false });

        if (userId) {
            query.andWhere('(notification.userId = :userId OR notification.userId IS NULL)', { userId });
        }

        return query.getCount();
    }

    async markAsRead(id: string): Promise<void> {
        await this.notificationRepo.update(id, { read: true });
    }

    async markAllAsRead(userId?: string): Promise<void> {
        const query = this.notificationRepo.createQueryBuilder()
            .update(Notification)
            .set({ read: true })
            .where('read = :read', { read: false });

        if (userId) {
            query.andWhere('(userId = :userId OR userId IS NULL)', { userId });
        }

        await query.execute();
    }
}
