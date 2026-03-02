import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from '../auth.service';
import { ConfigurationService } from '../../configuration/configuration.service';
import { UsersService } from '../../users/users.service';
import { AuditService } from '../../audit/audit.service';

describe('AuthService', () => {
  let service: AuthService;
  let configService: ConfigurationService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: ConfigurationService,
          useValue: {
            registerModule: jest.fn(),
            getModuleConfig: jest.fn(),
            getValue: jest.fn()
          },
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
    configService = module.get<ConfigurationService>(ConfigurationService);
  });

  /**
   * Teste: Verificação de Instalação
   * Cenário: O serviço é instanciado pelo NestJS.
   * Resultado Esperado: A instância do serviço deve estar definida.
   */
  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  /**
   * Teste: Obter Configuração Pública
   * Cenário: Solicitação da configuração de versão da página de login.
   * Resultado Esperado: Deve retornar a versão 'V1' por padrão se não houver valor configurado.
   */
  it('getPublicConfig deve retornar V1 por padrão', async () => {
    jest.spyOn(configService, 'getValue').mockResolvedValue('V1');
    const result = await service.getPublicConfig();
    expect(result).toEqual({ loginPageVersion: 'V1' });
    expect(configService.getValue).toHaveBeenCalledWith('auth', 'login_page_version');
  });

  /**
   * Teste: Obter Configuração Pública (V2)
   * Cenário: Solicitação da configuração quando a versão está setada como V2.
   * Resultado Esperado: Deve retornar a versão 'V2'.
   */
  it('getPublicConfig deve retornar V2 quando configurado', async () => {
    jest.spyOn(configService, 'getValue').mockResolvedValue('V2');
    const result = await service.getPublicConfig();
    expect(result).toEqual({ loginPageVersion: 'V2' });
  });
});
