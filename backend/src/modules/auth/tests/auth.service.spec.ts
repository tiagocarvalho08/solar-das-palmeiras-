import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from '../auth.service';
import { ConfigurationService } from '../../configuration/configuration.service';
import { UsersService } from '../../users/users.service';
import { AuditService } from '../../audit/audit.service';

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: ConfigurationService,
          useValue: { registerModule: jest.fn(), getModuleConfig: jest.fn() },
        },
        {
          provide: UsersService,
          useValue: { findOneByUsernameWithPassword: jest.fn(), findByIdWithMfa: jest.fn(), enableMfa: jest.fn() },
        },
        {
          provide: AuditService,
          useValue: { registerEvent: jest.fn() },
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
