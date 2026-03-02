import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AddressMasterService } from '../address-master.service';
import { AddressMaster } from '../address-master.entity';
import { NotFoundException } from '@nestjs/common';

// Mock do Axios
jest.mock('axios', () => ({
    get: jest.fn(),
}));
const axios = require('axios');

describe('AddressMasterService', () => {
    let service: AddressMasterService;
    let repository: Repository<AddressMaster>;

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                AddressMasterService,
                {
                    provide: getRepositoryToken(AddressMaster),
                    useValue: {
                        findOne: jest.fn(),
                        create: jest.fn(),
                        save: jest.fn(),
                        createQueryBuilder: jest.fn(),
                    },
                },
            ],
        }).compile();

        service = module.get<AddressMasterService>(AddressMasterService);
        repository = module.get<Repository<AddressMaster>>(getRepositoryToken(AddressMaster));
    });

    /**
     * Teste: Verificação de Instalação
     * Cenário: O serviço é instanciado pelo NestJS.
     * Resultado Esperado: A instância do serviço deve estar definida.
     */
    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('findByCep', () => {
        /**
         * Teste: Busca por CEP (Sucesso no Banco)
         * Cenário: O CEP informado existe na base de dados local.
         * Resultado Esperado: Deve retornar o endereço do banco sem chamar a API externa.
         */
        it('deve retornar endereço do banco de dados se existir', async () => {
            const mockAddress = { cep: '71680348', logradouro: 'Rua Teste', ativo: true };
            jest.spyOn(repository, 'findOne').mockResolvedValue(mockAddress as any);

            const result = await service.findByCep('71680-348');

            expect(result).toEqual(mockAddress);
            expect(repository.findOne).toHaveBeenCalledWith({ where: { cep: '71680348', ativo: true } });
            expect(axios.get).not.toHaveBeenCalled();
        });

        /**
         * Teste: Busca por CEP (BrasilAPI Sucesso)
         * Cenário: O CEP não existe no banco, mas é encontrado na BrasilAPI.
         * Resultado Esperado: Deve buscar na API, salvar no banco e retornar o novo endereço.
         */
        it('deve buscar na BrasilAPI se não encontrar no banco', async () => {
            jest.spyOn(repository, 'findOne').mockResolvedValue(null);

            const mockApiData = {
                cep: '71680348',
                state: 'DF',
                city: 'Brasília',
                neighborhood: 'Jardim Botânico',
                street: 'Condomínio Privê',
            };
            axios.get.mockResolvedValue({ data: mockApiData });

            const mockSavedAddress = { ...mockApiData, pais: 'Brasil', ativo: true };
            jest.spyOn(repository, 'create').mockReturnValue(mockSavedAddress as any);
            jest.spyOn(repository, 'save').mockResolvedValue(mockSavedAddress as any);

            const result = await service.findByCep('71680348');

            expect(axios.get).toHaveBeenCalledWith(expect.stringContaining('71680348'));
            expect(repository.create).toHaveBeenCalled();
            expect(repository.save).toHaveBeenCalled();
            expect(result.cep).toBe('71680348');
        });

        /**
         * Teste: Busca por CEP (Não Encontrado)
         * Cenário: O CEP não existe no banco e a BrasilAPI retorna erro ou não encontra.
         * Resultado Esperado: Deve lançar NotFoundException.
         */
        it('deve lançar NotFoundException se não encontrar em lugar nenhum', async () => {
            jest.spyOn(repository, 'findOne').mockResolvedValue(null);
            axios.get.mockRejectedValue(new Error('CEP não encontrado'));

            await expect(service.findByCep('99999999')).rejects.toThrow(NotFoundException);
        });
    });
});
