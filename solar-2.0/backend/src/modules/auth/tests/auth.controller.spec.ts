import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from '../auth.controller';
import { AuthService } from '../auth.service';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: {
            login: jest.fn(),
            verifyMfa: jest.fn(),
            generateMfaSecret: jest.fn(),
            enableMfa: jest.fn(),
            getPublicConfig: jest.fn(),
          },
        },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    authService = module.get<AuthService>(AuthService);
  });

  /**
   * Teste: Verificação de Instalação
   * Cenário: O controller é instanciado pelo NestJS.
   * Resultado Esperado: A instância do controller deve estar definida.
   */
  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  /**
   * Teste: Obter Configuração de Auth
   * Cenário: Chamada ao endpoint público de configuração.
   * Resultado Esperado: Deve chamar o método getPublicConfig do AuthService e retornar o resultado.
   */
  it('getConfig deve retornar a configuração pública', async () => {
    const mockConfig = { loginPageVersion: 'V2', loginImagesDir: undefined };
    jest.spyOn(authService, 'getPublicConfig').mockResolvedValue(mockConfig);

    const result = await controller.getConfig();
    expect(result).toEqual(mockConfig);
    expect(authService.getPublicConfig).toHaveBeenCalled();
  });
});
