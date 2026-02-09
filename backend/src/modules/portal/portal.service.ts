import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { PortalPage, PortalPageStatus } from './entities/portal-page.entity';
import { PortalSession } from './entities/portal-session.entity';
import { PortalField } from './entities/portal-field.entity';
import { PortalHistory } from './entities/portal-history.entity';
import { CreatePortalPageDto, UpdatePortalPageDto } from './dto/portal.dto';
import { AuditService } from '../audit/audit.service';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { PaginatedResult } from '../../common/interfaces/paginated-result.interface';

@Injectable()
export class PortalService {
    constructor(
        @InjectRepository(PortalPage)
        private pageRepo: Repository<PortalPage>,
        @InjectRepository(PortalSession)
        private sessionRepo: Repository<PortalSession>,
        @InjectRepository(PortalField)
        private fieldRepo: Repository<PortalField>,
        @InjectRepository(PortalHistory)
        private historyRepo: Repository<PortalHistory>,
        private auditService: AuditService,
        private dataSource: DataSource,
    ) { }

    async findAll(pagination: PaginationDto): Promise<PaginatedResult<PortalPage>> {
        const { page = 1, limit = 10, q } = pagination;
        const qb = this.pageRepo.createQueryBuilder('page');

        if (q) {
            qb.where('page.title ILIKE :q OR page.slug ILIKE :q', { q: `%${q}%` });
        }

        qb.orderBy('page.created_at', 'DESC');
        qb.skip((page - 1) * limit).take(limit);

        const [data, total] = await qb.getManyAndCount();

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

    async findOne(id: string): Promise<PortalPage> {
        const page = await this.pageRepo.findOneBy({ id });
        if (!page) throw new NotFoundException('portal:errors.pageNotFound');
        return page;
    }

    async findBySlug(slug: string, isAdmin = false): Promise<any> {
        const where: any = { slug };
        if (!isAdmin) {
            where.status = PortalPageStatus.PUBLISHED;
        }
        const page = await this.pageRepo.findOneBy(where);
        if (!page) throw new NotFoundException('portal:errors.pageNotFound');

        const sessions = await this.sessionRepo.find({
            where: { page_id: page.id },
            order: { order_index: 'ASC' }
        });

        const sessionsWithFields = await Promise.all(sessions.map(async (sess) => {
            const fields = await this.fieldRepo.find({ where: { session_id: sess.id } });
            return {
                ...sess,
                fields
            };
        }));

        return {
            ...page,
            sessions: sessionsWithFields
        };
    }

    async create(dto: CreatePortalPageDto, user: any): Promise<PortalPage> {
        const existing = await this.pageRepo.findOneBy({ slug: dto.slug });
        if (existing) throw new BadRequestException('portal:errors.slugAlreadyExists');

        const page = this.pageRepo.create(dto);
        const saved = await this.pageRepo.save(page);

        await this.auditService.registerEvent({
            operation: 'PORTAL_PAGE_CREATED',
            moduleName: 'portal',
            user: { id: user.id, name: user.fullName },
            detail: { pageId: saved.id, slug: saved.slug }
        });

        return saved;
    }

    async update(id: string, dto: UpdatePortalPageDto, user: any): Promise<any> {
        const page = await this.findOne(id);
        const queryRunner = this.dataSource.createQueryRunner();

        await queryRunner.connect();
        await queryRunner.startTransaction();

        try {
            if (dto.slug && dto.slug !== page.slug) {
                const existing = await queryRunner.manager.findOne(PortalPage, { where: { slug: dto.slug } });
                if (existing) throw new BadRequestException('portal:errors.slugAlreadyExists');
                page.slug = dto.slug;
            }

            if (dto.title) page.title = dto.title;
            if (dto.status) page.status = dto.status;
            await queryRunner.manager.save(page);

            if (dto.sessions) {
                await queryRunner.manager.update(PortalSession, { page_id: id }, { deleted_at: new Date() });

                for (let i = 0; i < dto.sessions.length; i++) {
                    const sessDto = dto.sessions[i];
                    let session: PortalSession | null = null;

                    if (sessDto.id) {
                        session = await queryRunner.manager.findOne(PortalSession, { where: { id: sessDto.id } });
                        if (session) {
                            session.order_index = i;
                            session.deleted_at = null;
                        }
                    }

                    if (!session) {
                        session = queryRunner.manager.create(PortalSession, {
                            page_id: id,
                            session_type: sessDto.session_type,
                            order_index: i
                        });
                    }

                    const savedSession = await queryRunner.manager.save(session);
                    await queryRunner.manager.delete(PortalField, { session_id: savedSession.id });

                    if (sessDto.fields) {
                        const fields = sessDto.fields.map(f => queryRunner.manager.create(PortalField, {
                            ...f,
                            session_id: savedSession.id
                        }));
                        await queryRunner.manager.save(fields);
                    }
                }
            }

            const latestHistory = await queryRunner.manager.findOne(PortalHistory, {
                where: { page_id: id },
                order: { version_number: 'DESC' }
            });
            const newVersion = (latestHistory?.version_number || 0) + 1;

            const history = queryRunner.manager.create(PortalHistory, {
                page_id: id,
                version_number: newVersion,
                created_by_user_id: user.id,
                created_by_user_name: user.fullName
            });
            await queryRunner.manager.save(history);

            await queryRunner.commitTransaction();

            await this.auditService.registerEvent({
                operation: 'PORTAL_PAGE_UPDATED',
                moduleName: 'portal',
                user: { id: user.id, name: user.fullName },
                detail: { pageId: id, version: newVersion }
            });

            return this.findBySlug(page.slug, true);
        } catch (err) {
            await queryRunner.rollbackTransaction();
            throw err;
        } finally {
            await queryRunner.release();
        }
    }

    async remove(id: string, user: any): Promise<void> {
        const page = await this.findOne(id);
        await this.pageRepo.remove(page);

        await this.auditService.registerEvent({
            operation: 'PORTAL_PAGE_DELETED',
            moduleName: 'portal',
            user: { id: user.id, name: user.fullName },
            detail: { pageId: id, slug: page.slug }
        });
    }
}
