import { Test, TestingModule } from '@nestjs/testing';
import { DriveService } from '../drive.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DriveFile, AccessType } from '../entities/drive-file.entity';
import { DriveFileVersion } from '../entities/drive-file-version.entity';
import { ConfigurationService } from '../../configuration/configuration.service';
import { AuditService } from '../../audit/audit.service';
import { UnauthorizedException, NotFoundException } from '@nestjs/common';
import * as fs from 'fs';

jest.mock('fs');

describe('DriveService', () => {
    let service: DriveService;
    let fileRepo: any;
    let versionRepo: any;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                DriveService,
                {
                    provide: getRepositoryToken(DriveFile),
                    useValue: {
                        findOne: jest.fn(),
                        save: jest.fn(),
                    },
                },
                {
                    provide: getRepositoryToken(DriveFileVersion),
                    useValue: {
                        findOneBy: jest.fn(),
                        findOne: jest.fn(),
                        findBy: jest.fn(),
                    },
                },
                {
                    provide: ConfigurationService,
                    useValue: { registerModule: jest.fn() },
                },
                {
                    provide: AuditService,
                    useValue: { registerEvent: jest.fn() },
                },
            ],
        }).compile();

        service = module.get<DriveService>(DriveService);
        fileRepo = module.get(getRepositoryToken(DriveFile));
        versionRepo = module.get(getRepositoryToken(DriveFileVersion));

        // Setup storage path for tests
        (service as any).storagePath = '/tmp/storage';
    });

    describe('getDownloadStream', () => {
        /**
         * TESTE: throw UnauthorizedException if file is RESTRICTED
         * CENÁRIO: O arquivo no Drive é 'restricted' e a requisição não possui usuário autenticado.
         * RESULTADO ESPERADO: Deve lançar UnauthorizedException, protegendo o arquivo mesmo em rotas públicas.
         */
        it('should throw UnauthorizedException if file is RESTRICTED and no user is provided', async () => {
            const mockFile = {
                id: 'file-id',
                access_type: AccessType.RESTRICTED,
                lastVersion: { storage_path: 'path/to/file', mime_type: 'image/png', size: 100 },
            };

            fileRepo.findOne.mockResolvedValue(mockFile);

            await expect(service.getDownloadStream('file-id', undefined, null))
                .rejects.toThrow(UnauthorizedException);
        });

        /**
     * TESTE: allow download if file is PUBLIC
     * CENÁRIO: O arquivo no Drive possui access_type 'public'.
     * RESULTADO ESPERADO: O download deve ser permitido sem necessidade de token (usuário nulo).
     */
        it('should allow download if file is PUBLIC and no user is provided', async () => {
            const mockFile = {
                id: 'file-id',
                access_type: AccessType.PUBLIC,
                lastVersion: { storage_path: 'path/to/file', mime_type: 'image/png', size: 100 },
            };

            fileRepo.findOne.mockResolvedValue(mockFile);
            (fs.existsSync as jest.Mock).mockReturnValue(true);
            (fs.createReadStream as jest.Mock).mockReturnValue({});

            const result = await service.getDownloadStream('file-id', undefined, null);
            expect(result).toBeDefined();
            expect(result.mime_type).toBe('image/png');
        });

        /**
     * TESTE: allow download if file is RESTRICTED and user IS provided
     * CENÁRIO: O arquivo é protegido, mas a requisição provê um usuário autenticado.
     * RESULTADO ESPERADO: O acesso deve ser concedido normalmente.
     */
        it('should allow download if file is RESTRICTED and user IS provided', async () => {
            const mockFile = {
                id: 'file-id',
                access_type: AccessType.RESTRICTED,
                lastVersion: { storage_path: 'path/to/file', mime_type: 'image/png', size: 100 },
            };
            const mockUser = { id: 'user-id' };

            fileRepo.findOne.mockResolvedValue(mockFile);
            (fs.existsSync as jest.Mock).mockReturnValue(true);
            (fs.createReadStream as jest.Mock).mockReturnValue({});

            const result = await service.getDownloadStream('file-id', undefined, mockUser);
            expect(result).toBeDefined();
            expect(result.mime_type).toBe('image/png');
        });
    });
});
