import { Injectable, Logger, OnModuleInit, BadRequestException, NotFoundException, InternalServerErrorException, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DriveFile, AccessType } from './entities/drive-file.entity';
import { DriveFileVersion } from './entities/drive-file-version.entity';
import { ConfigurationService } from '../configuration/configuration.service';
import { AuditService } from '../audit/audit.service';
import { PaginationDto } from '../../common/dto/pagination.dto';
import { PaginatedResult } from '../../common/interfaces/paginated-result.interface';
import { TypeORMQueryBuilder } from '../../common/utils/typeorm-query-builder';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { CreateDriveFileDto, UploadVersionDto, UpdateDriveFileDto } from './dto/drive.dto';

@Injectable()
export class DriveService implements OnModuleInit {
    private readonly logger = new Logger(DriveService.name);
    private storagePath: string;

    constructor(
        @InjectRepository(DriveFile)
        private fileRepo: Repository<DriveFile>,
        @InjectRepository(DriveFileVersion)
        private versionRepo: Repository<DriveFileVersion>,
        private configService: ConfigurationService,
        private auditService: AuditService,
    ) { }

    onModuleInit() {
        // Registrar configurações do Drive
        this.configService.registerModule({
            key: 'drive',
            labelI18nKey: 'drive:config.title',
            icon: 'HardDrive',
            category: 'system',
            items: [
                {
                    key: 'storage_mode',
                    type: 'select',
                    labelI18nKey: 'drive:config.storage_mode',
                    options: ['LOCAL', 'S3'],
                    defaultValue: 'LOCAL',
                    scope: 'GLOBAL'
                },
                {
                    key: 'local_path',
                    type: 'text',
                    labelI18nKey: 'drive:config.local_path',
                    defaultValue: '/app/storage',
                    scope: 'GLOBAL',
                    condition: { key: 'storage_mode', operator: 'eq', value: 'LOCAL' }
                }
            ]
        });

        this.storagePath = process.env.STORAGE_PATH || path.resolve(__dirname, '../../../../storage');
        if (!fs.existsSync(this.storagePath)) {
            fs.mkdirSync(this.storagePath, { recursive: true });
        }
    }

    async findAll(pagination: PaginationDto, userId?: string, isAdmin: boolean = false): Promise<PaginatedResult<DriveFile>> {
        const qb = this.fileRepo.createQueryBuilder('file')
            .leftJoinAndSelect('file.lastVersion', 'lastVersion')
            .leftJoinAndSelect('lastVersion.user', 'lastUser');

        // Regra de visibilidade: se não for admin, arquivos restritos não aparecem na listagem geral
        // A menos que o usuário tenha permissão específica (futuro: check permissions)
        // Por enquanto, filtros simplificados.
        const isActive = pagination.filters?.active !== undefined ? pagination.filters.active === 'true' : true;
        console.log(`[DriveService] findAll - active filter: ${isActive}, isAdmin: ${isAdmin}`);
        qb.andWhere('file.active = :active', { active: isActive });

        if (!isAdmin) {
            qb.andWhere('file.access_type = :public', { public: AccessType.PUBLIC });
        }

        const allowedFields = ['name', 'origin_module', 'access_type', 'active'];
        TypeORMQueryBuilder.applyFilters(qb, pagination.filters, allowedFields);

        if (pagination.q) {
            qb.andWhere('(file.name ILIKE :q OR file.description ILIKE :q)', { q: `%${pagination.q}%` });
        }

        qb.orderBy('file.updated_at', 'DESC');
        qb.skip(((pagination.page || 1) - 1) * (pagination.limit || 10))
            .take(pagination.limit || 10);

        const [data, total] = await qb.getManyAndCount();

        return {
            data,
            meta: {
                total,
                page: Number(pagination.page || 1),
                limit: Number(pagination.limit || 10),
                lastPage: Math.ceil(total / (pagination.limit || 10)),
            }
        };
    }

    async findOne(id: string): Promise<DriveFile> {
        const file = await this.fileRepo.findOne({
            where: { id },
            relations: ['lastVersion', 'lastVersion.user']
        });
        if (!file) throw new NotFoundException('drive:errors.fileNotFound');
        return file;
    }

    async getVersions(fileId: string): Promise<DriveFileVersion[]> {
        return this.versionRepo.find({
            where: { file_id: fileId },
            relations: ['user'],
            order: { version_number: 'DESC' }
        });
    }

    async uploadFile(dto: CreateDriveFileDto, file: any, user: any): Promise<DriveFile> {
        if (!file) throw new BadRequestException('drive:errors.noFileUploaded');

        // 1. Criar Registro do Arquivo
        const driveFile = this.fileRepo.create({
            ...dto,
            current_version: 1,
            active: true
        });
        const savedFile = await this.fileRepo.save(driveFile);

        // 2. Salvar Versão Inicial
        const version = await this.saveVersion(savedFile, file, 1, dto.description || 'Initial version', dto.origin_module || '', user);

        // 3. Atualizar link da versão no arquivo pai
        await this.fileRepo.update(savedFile.id, {
            last_version_id: version.id,
            updated_at: new Date()
        });

        // 3. Auditoria
        await this.auditService.registerEvent({
            operation: 'DRIVE_FILE_CREATED',
            moduleName: 'drive',
            user: { id: user.id, name: user.fullName },
            detail: { fileId: savedFile.id, name: savedFile.name }
        });

        return this.findOne(savedFile.id);
    }

    async uploadNewVersion(id: string, dto: UploadVersionDto, file: any, user: any): Promise<DriveFile> {
        const driveFile = await this.findOne(id);
        if (!file) throw new BadRequestException('drive:errors.noFileUploaded');

        const newVersionNumber = driveFile.current_version + 1;

        // 1. Salvar Nova Versão
        const version = await this.saveVersion(driveFile, file, newVersionNumber, dto.description || '', dto.adding_module || '', user);

        // 2. Atualizar Arquivo principal (current_version e last_version_id)
        await this.fileRepo.update(id, {
            current_version: newVersionNumber,
            last_version_id: version.id,
            updated_at: new Date()
        });

        console.log(`[DriveService] File ${id} updated to version ${newVersionNumber}. last_version_id: ${version.id}`);

        // 3. Auditoria
        await this.auditService.registerEvent({
            operation: 'DRIVE_FILE_VERSION_ADDED',
            moduleName: 'drive',
            user: { id: user.id, name: user.fullName },
            detail: { fileId: driveFile.id, version: newVersionNumber }
        });

        return this.findOne(id);
    }

    private async saveVersion(driveFile: DriveFile, file: any, versionNumber: number, description: string, addingModule: string, user: any): Promise<DriveFileVersion> {
        // Criar subpasta por ID de arquivo para evitar colisões e manter nome original
        const fileDir = path.join('uploads', driveFile.id);
        const fileName = `${versionNumber}_${file.originalname}`;
        const relativePath = path.join(fileDir, fileName);
        const fullPath = path.join(this.storagePath, relativePath);

        // Garantir pastas
        const dir = path.dirname(fullPath);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

        // Salvar arquivo
        if (file.buffer) {
            fs.writeFileSync(fullPath, file.buffer);
        } else if (file.path) {
            fs.renameSync(file.path, fullPath);
        } else {
            throw new InternalServerErrorException('drive:errors.invalidFileBuffer');
        }

        const version = this.versionRepo.create({
            file_id: driveFile.id,
            version_number: versionNumber,
            description,
            storage_path: relativePath,
            mime_type: file.mimetype,
            size: file.size,
            adding_module: addingModule || driveFile.origin_module,
            user_id: user?.id
        });

        const savedVersion = await this.versionRepo.save(version);
        return savedVersion;
    }

    async getDownloadStream(fileId: string, versionNumber?: number, user?: any) {
        let version: DriveFileVersion;

        if (versionNumber) {
            version = (await this.versionRepo.findOneBy({ file_id: fileId, version_number: versionNumber }))!;
        } else {
            const file = await this.findOne(fileId);

            // Segurança: Se for restrito e não houver usuário, bloqueia (acesso anônimo em rota pública)
            if (file.access_type === AccessType.RESTRICTED && !user) {
                throw new UnauthorizedException('drive:errors.unauthorizedAccess');
            }

            version = file.lastVersion!;
        }

        if (!version) {
            // Fallback: se last_version_id for nulo, tenta pegar a versão mais recente por número
            version = (await this.versionRepo.findOne({
                where: { file_id: fileId },
                order: { version_number: 'DESC' }
            }))!;
        }

        if (!version) throw new NotFoundException('drive:errors.versionNotFound');

        // Atualizar data de acesso
        const file = await this.findOne(fileId);
        file.last_accessed_at = new Date();
        await this.fileRepo.save(file);

        const fullPath = path.join(this.storagePath, version.storage_path);
        if (!fs.existsSync(fullPath)) throw new NotFoundException('drive:errors.physicalFileNotFound');

        return {
            stream: fs.createReadStream(fullPath),
            mime_type: version.mime_type,
            size: version.size,
            name: version.storage_path.split(path.sep).pop()?.replace(/^\d+_/, '') || version.storage_path
        };
    }

    async update(id: string, dto: UpdateDriveFileDto, user: any): Promise<DriveFile> {
        const file = await this.findOne(id);
        if (dto.active === true && file.active === false) {
            file.deleted_at = null;
        }

        Object.assign(file, dto);
        const saved = await this.fileRepo.save(file);

        await this.auditService.registerEvent({
            operation: 'DRIVE_FILE_UPDATED',
            moduleName: 'drive',
            user: { id: user.id, name: user.fullName },
            detail: { fileId: id, changes: dto }
        });

        return saved;
    }

    async softDelete(id: string, user: any): Promise<void> {
        const file = await this.findOne(id);
        file.active = false;
        file.deleted_at = new Date();
        await this.fileRepo.save(file);

        await this.auditService.registerEvent({
            operation: 'DRIVE_FILE_DELETED',
            moduleName: 'drive',
            user: { id: user.id, name: user.fullName },
            detail: { fileId: id }
        });
    }

    async findCleanupCandidates(days: number): Promise<DriveFile[]> {
        const threshold = new Date();
        threshold.setDate(threshold.getDate() - days);

        return this.fileRepo.createQueryBuilder('file')
            .leftJoinAndSelect('file.lastVersion', 'lastVersion')
            .where('file.active = :active', { active: true })
            .andWhere('file.is_purged = :isPurged', { isPurged: false })
            .andWhere('(file.last_accessed_at < :threshold OR (file.last_accessed_at IS NULL AND file.created_at < :threshold))', { threshold })
            .orderBy('file.last_accessed_at', 'ASC')
            .getMany();
    }

    async purgeFiles(ids: string[], user: any): Promise<number> {
        let count = 0;
        for (const id of ids) {
            try {
                const file = await this.findOne(id);
                if (file.is_purged) continue;

                const versions = await this.versionRepo.findBy({ file_id: id });
                for (const version of versions) {
                    const fullPath = path.join(this.storagePath, version.storage_path);
                    if (fs.existsSync(fullPath)) {
                        fs.unlinkSync(fullPath);
                    }
                }

                file.is_purged = true;
                await this.fileRepo.save(file);
                count++;

                await this.auditService.registerEvent({
                    operation: 'DRIVE_FILE_PURGED',
                    moduleName: 'drive',
                    user: { id: user.id, name: user.fullName },
                    detail: { fileId: id, name: file.name }
                });
            } catch (error) {
                this.logger.error(`Failed to purge file ${id}: ${error.message}`);
            }
        }
        return count;
    }

    async findByNameAndModule(name: string, originModule: string): Promise<DriveFile | null> {
        return this.fileRepo.findOne({
            where: { name, origin_module: originModule, active: true },
            relations: ['lastVersion']
        });
    }
}
