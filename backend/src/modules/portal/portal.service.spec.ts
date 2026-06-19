import { Test, TestingModule } from '@nestjs/testing';
import { PortalService } from './portal.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PortalPage } from './entities/portal-page.entity';
import { PortalSession } from './entities/portal-session.entity';
import { PortalField } from './entities/portal-field.entity';
import { PortalHistory } from './entities/portal-history.entity';
import { AuditService } from '../audit/audit.service';
import { DataSource } from 'typeorm';
import { DriveService } from '../drive/drive.service';

describe('PortalService', () => {
  let service: PortalService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PortalService,
        {
          provide: getRepositoryToken(PortalPage),
          useValue: {
            findOneBy: jest.fn(),
            save: jest.fn(),
            remove: jest.fn(),
            createQueryBuilder: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(PortalSession),
          useValue: {
            find: jest.fn(),
            save: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(PortalField),
          useValue: {
            find: jest.fn(),
            save: jest.fn(),
          },
        },
        {
          provide: getRepositoryToken(PortalHistory),
          useValue: {
            find: jest.fn(),
            findOne: jest.fn(),
            save: jest.fn(),
          },
        },
        {
          provide: AuditService,
          useValue: {
            registerEvent: jest.fn(),
          },
        },
        {
          provide: DataSource,
          useValue: {
            createQueryRunner: jest.fn().mockReturnValue({
              connect: jest.fn(),
              startTransaction: jest.fn(),
              commitTransaction: jest.fn(),
              rollbackTransaction: jest.fn(),
              release: jest.fn(),
              manager: {
                save: jest.fn(),
                update: jest.fn(),
                delete: jest.fn(),
                create: jest.fn(),
                findOne: jest.fn(),
              },
            }),
          },
        },
        {
          provide: DriveService,
          useValue: {
            findByNameAndModule: jest.fn(),
            uploadFile: jest.fn(),
            uploadNewVersion: jest.fn(),
            softDelete: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<PortalService>(PortalService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
