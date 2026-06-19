import { Test, TestingModule } from '@nestjs/testing';
import { PortalController } from './portal.controller';
import { PortalService } from './portal.service';
import { PortalAiService } from './portal-ai.service';
import { PermissionsService } from '../permissions/permissions.service';
import { AuditService } from '../audit/audit.service';
import { Reflector } from '@nestjs/core';
import { ModuleRef } from '@nestjs/core';

describe('PortalController', () => {
  let controller: PortalController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [PortalController],
      providers: [
        {
          provide: PortalService,
          useValue: {
            findAll: jest.fn(),
            findBySlug: jest.fn(),
            findOne: jest.fn(),
            create: jest.fn(),
            update: jest.fn(),
            remove: jest.fn(),
            duplicate: jest.fn(),
            getJson: jest.fn(),
            getHistory: jest.fn(),
            getHistoryVersion: jest.fn(),
            restoreVersion: jest.fn(),
            getOrGenerateStaticHtml: jest.fn(),
          },
        },
        {
          provide: PortalAiService,
          useValue: {
            generatePageUpdate: jest.fn(),
          },
        },
        {
          provide: PermissionsService,
          useValue: {
            hasPermission: jest.fn(),
          },
        },
        {
          provide: AuditService,
          useValue: {
            registerEvent: jest.fn(),
          },
        },
        {
          provide: Reflector,
          useValue: {
            get: jest.fn(),
            getAllAndOverride: jest.fn(),
          },
        },
        {
          provide: ModuleRef,
          useValue: {
            get: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<PortalController>(PortalController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
