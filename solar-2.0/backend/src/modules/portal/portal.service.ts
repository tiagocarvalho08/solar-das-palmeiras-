import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import * as fs from 'fs/promises';
import * as path from 'path';
import { PortalPage, PortalPageStatus } from './entities/portal-page.entity';
import { PortalSession } from './entities/portal-session.entity';
import { PortalField } from './entities/portal-field.entity';
import { PortalHistory } from './entities/portal-history.entity';
import { CreatePortalPageDto, UpdatePortalPageDto } from './dto/portal.dto';
import { AuditService } from '../audit/audit.service';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { PaginatedResult } from '../../common/interfaces/paginated-result.interface';
import { DriveService } from '../drive/drive.service';
import { AccessType } from '../drive/entities/drive-file.entity';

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
        private readonly driveService: DriveService,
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

    async findBySlug(slug: string, isAdmin = false, isAuthenticated = false): Promise<any> {
        const page = await this.pageRepo.findOneBy({ slug });
        if (!page) throw new NotFoundException('portal:errors.pageNotFound');

        if (!isAdmin) {
            // Se não for admin, a página deve estar publicada
            if (page.status !== PortalPageStatus.PUBLISHED) {
                throw new NotFoundException('portal:errors.pageNotFound');
            }

            // Se não for pública e o usuário não estiver autenticado, bloqueia
            if (!page.is_public && !isAuthenticated) {
                throw new NotFoundException('portal:errors.pageNotFound');
            }
        }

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
            user: { id: user?.id || 'system', name: user?.fullName || user?.username || 'Sistema' },
            detail: { pageId: saved.id, slug: saved.slug }
        });

        return saved;
    }

    async update(id: string, dto: UpdatePortalPageDto, user: any): Promise<any> {
        const page = await this.findOne(id);
        const oldSlug = page.slug;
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
            if (dto.is_public !== undefined) page.is_public = dto.is_public;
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
                            // Update anchor if provided, or if missing in DB but needed? 
                            // Actually, let's allow updating it from DTO
                            if (sessDto.anchor_id) session.anchor_id = sessDto.anchor_id;
                            else if (!session.anchor_id) session.anchor_id = `${sessDto.session_type}_${i + 1}`;
                        }
                    }

                    if (!session) {
                        session = queryRunner.manager.create(PortalSession, {
                            page_id: id,
                            session_type: sessDto.session_type,
                            order_index: i
                        });
                    }

                    // Handle Anchor ID
                    if (!sessDto.anchor_id) {
                        // Generate default: type_index (e.g. hero_1, features_2)
                        // Use loop index + 1 to be 1-based
                        session.anchor_id = `${sessDto.session_type}_${i + 1}`;
                    } else {
                        session.anchor_id = sessDto.anchor_id;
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
                created_by_user_id: user?.id || 'system',
                created_by_user_name: user?.fullName || user?.username || 'Sistema',
                snapshot: JSON.stringify(await this.getJson(id)) // Save snapshot
            });
            await queryRunner.manager.save(history);

            await queryRunner.commitTransaction();

            // Cache invalidation/generation for static pages
            if (oldSlug !== page.slug && oldSlug.startsWith('static-')) {
                await this.deleteStaticHtmlFile(oldSlug, user);
            }
            if (page.slug.startsWith('static-')) {
                const updatedPage = await this.findBySlug(page.slug, true);
                const htmlSession = updatedPage.sessions?.find((s: any) => s.session_type === 'html');
                const htmlField = htmlSession?.fields?.find((f: any) => f.field_key === 'html_content');
                const htmlContent = htmlField?.text_value || '';
                
                if (htmlContent && page.status === PortalPageStatus.PUBLISHED) {
                    await this.writeStaticHtmlFile(page.slug, htmlContent, user);
                } else {
                    await this.deleteStaticHtmlFile(page.slug, user);
                }
            }

            await this.auditService.registerEvent({
                operation: 'PORTAL_PAGE_UPDATED',
                moduleName: 'portal',
                user: { id: user?.id || 'system', name: user?.fullName || user?.username || 'Sistema' },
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
        if (page.slug.startsWith('static-')) {
            await this.deleteStaticHtmlFile(page.slug, user);
        }
        await this.pageRepo.remove(page);

        await this.auditService.registerEvent({
            operation: 'PORTAL_PAGE_DELETED',
            moduleName: 'portal',
            user: { id: user.id, name: user.fullName },
            detail: { pageId: id, slug: page.slug }
        });
    }

    async duplicate(id: string, newSlug: string, user: any): Promise<any> {
        const originalPage = await this.findBySlug((await this.findOne(id)).slug, true);
        const queryRunner = this.dataSource.createQueryRunner();

        await queryRunner.connect();
        await queryRunner.startTransaction();

        try {
            // Check if slug exists
            const existing = await queryRunner.manager.findOne(PortalPage, { where: { slug: newSlug } });
            if (existing) throw new BadRequestException('portal:errors.slugAlreadyExists');

            // 1. Create New Page
            const newPage = queryRunner.manager.create(PortalPage, {
                title: `${originalPage.title} (Cópia)`,
                slug: newSlug,
                status: PortalPageStatus.DRAFT
            });
            const savedPage = await queryRunner.manager.save(newPage);

            // 2. Duplicate Sessions
            if (originalPage.sessions && originalPage.sessions.length > 0) {
                for (const sess of originalPage.sessions) {
                    const newSession = queryRunner.manager.create(PortalSession, {
                        page_id: savedPage.id,
                        session_type: sess.session_type,
                        order_index: sess.order_index
                    });
                    const savedSession = await queryRunner.manager.save(newSession);

                    // 3. Duplicate Fields
                    if (sess.fields && sess.fields.length > 0) {
                        const newFields = sess.fields.map((f: any) => queryRunner.manager.create(PortalField, {
                            field_key: f.field_key,
                            field_type: f.field_type,
                            text_value: f.text_value,
                            session_id: savedSession.id
                        }));
                        await queryRunner.manager.save(newFields);
                    }
                }
            }

            await queryRunner.commitTransaction();

            await this.auditService.registerEvent({
                operation: 'PORTAL_PAGE_DUPLICATED',
                moduleName: 'portal',
                user: { id: user.id, name: user.fullName },
                detail: { originalPageId: id, newPageId: savedPage.id, newSlug }
            });

            return this.findBySlug(savedPage.slug, true);

        } catch (err) {
            await queryRunner.rollbackTransaction();
            throw err;
        } finally {
            await queryRunner.release();
        }
    }

    async getJson(id: string): Promise<any> {
        const page = await this.findBySlug((await this.findOne(id)).slug, true);

        const clean = (obj: any, keysToRemove: string[]) => {
            const newObj = { ...obj };
            keysToRemove.forEach(key => delete newObj[key]);
            return newObj;
        };

        const commonToRemove = ['id', 'created_at', 'updated_at', 'deleted_at'];

        const cleanSessions = page.sessions.map((sess: any) => {
            const cleanedSess = clean(sess, [...commonToRemove, 'page_id', 'order_index']);
            if (cleanedSess.fields) {
                cleanedSess.fields = cleanedSess.fields.map((f: any) => clean(f, [...commonToRemove, 'session_id']));
            }
            return cleanedSess;
        });

        const cleanedPage = clean(page, [...commonToRemove, 'status']);
        // We might want to keep status or not? Usually export/import keeps content, not state state. 
        // But user asked for "configuration". Let's keep status but maybe it forces DRAFT on import? 
        // The Prompt says "le a página e gera um JSON". Let's keep status in JSON but importing might override it.

        return {
            ...cleanedPage,
            sessions: cleanSessions
        };
    }

    async getHistory(pageId: string): Promise<PortalHistory[]> {
        return this.historyRepo.find({
            where: { page_id: pageId },
            order: { version_number: 'DESC' },
            select: ['id', 'version_number', 'created_at', 'created_by_user_name', 'description'] // Exclude snapshot for list
        });
    }

    async getHistoryVersion(id: string): Promise<PortalHistory> {
        const history = await this.historyRepo.findOne({ where: { id } });
        if (!history) throw new NotFoundException('portal:errors.historyNotFound');
        return history;
    }

    async restoreVersion(historyId: string, user: any): Promise<any> {
        const history = await this.getHistoryVersion(historyId);
        if (!history.snapshot) throw new BadRequestException('portal:errors.snapshotMissing');

        const snapshot = JSON.parse(history.snapshot);
        // Reuse update logic to restore. 
        // We need to map snapshot back to UpdateDto or just use internal logic?
        // restore is basically an update with the snapshot data.

        // Snapshot is the result of getJson, which has { title, slug, status, sessions: [...] }
        // UpdateDto expects { title?, slug?, status?, sessions: [...] }
        // It matches mostly.

        return this.update(history.page_id, snapshot, user);
    }

    private getPortalStaticFilePath(slug: string): string {
        const storagePath = process.env.STORAGE_PATH || path.resolve(__dirname, '../../../../storage');
        return path.join(storagePath, 'portal', `${slug}.html`);
    }

    async getOrGenerateStaticHtml(slug: string): Promise<string> {
        const filePath = this.getPortalStaticFilePath(slug);
        
        // 1. Tentar ler do disco
        try {
            const html = await fs.readFile(filePath, 'utf-8');
            return html;
        } catch (e) {
            // Arquivo não existe, vamos gerar a partir do banco
        }

        // 2. Buscar no banco
        const page = await this.findBySlug(slug, true);
        if (!page) {
            throw new NotFoundException('portal:errors.pageNotFound');
        }

        if (page.status !== PortalPageStatus.PUBLISHED) {
            throw new NotFoundException('portal:errors.pageNotFound');
        }

        const htmlSession = page.sessions?.find((s: any) => s.session_type === 'html');
        const htmlField = htmlSession?.fields?.find((f: any) => f.field_key === 'html_content');
        const htmlContent = htmlField?.text_value || '';

        if (!htmlContent) {
            throw new NotFoundException('portal:errors.pageNotFound');
        }

        // 3. Gravar no disco
        try {
            const dir = path.dirname(filePath);
            await fs.mkdir(dir, { recursive: true });
            await fs.writeFile(filePath, htmlContent, 'utf-8');
        } catch (err) {
            console.error('Falha ao gravar arquivo estático no disco:', err);
        }

        return htmlContent;
    }

    async deleteStaticHtmlFile(slug: string, user?: any): Promise<void> {
        const filePath = this.getPortalStaticFilePath(slug);
        try {
            await fs.unlink(filePath);
        } catch (e) {
            // Ignora se não existir
        }

        // Sincronizar com o Drive (Soft Delete)
        try {
            const fileName = `${slug}.html`;
            const existingFile = await this.driveService.findByNameAndModule(fileName, 'portal');
            if (existingFile) {
                const author = user || { id: 'system', fullName: 'Sistema' };
                await this.driveService.softDelete(existingFile.id, author);
            }
        } catch (err) {
            console.error('Falha ao sincronizar deleção lógica com o Drive:', err);
        }
    }

    async writeStaticHtmlFile(slug: string, htmlContent: string, user?: any): Promise<void> {
        const filePath = this.getPortalStaticFilePath(slug);
        try {
            const dir = path.dirname(filePath);
            await fs.mkdir(dir, { recursive: true });
            await fs.writeFile(filePath, htmlContent, 'utf-8');
        } catch (err) {
            console.error('Falha ao gravar arquivo estático no disco:', err);
        }

        // Sincronizar com o Drive
        try {
            const fileName = `${slug}.html`;
            const fileMock = {
                originalname: fileName,
                mimetype: 'text/html',
                buffer: Buffer.from(htmlContent, 'utf-8'),
                size: Buffer.byteLength(htmlContent, 'utf-8'),
            };

            const existingFile = await this.driveService.findByNameAndModule(fileName, 'portal');
            const author = user || { id: 'system', fullName: 'Sistema' };

            if (existingFile) {
                await this.driveService.uploadNewVersion(
                    existingFile.id,
                    { description: 'Atualização automática via Portal', adding_module: 'portal' },
                    fileMock,
                    author
                );
            } else {
                await this.driveService.uploadFile(
                    {
                        name: fileName,
                        description: 'Criado automaticamente via Portal',
                        access_type: AccessType.PUBLIC,
                        origin_module: 'portal'
                    },
                    fileMock,
                    author
                );
            }
        } catch (err) {
            console.error('Falha ao sincronizar gravação de HTML com o Drive:', err);
        }
    }
}

