import { Body, Controller, Get, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { AddressService } from './address.service';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam, ApiBody } from '@nestjs/swagger';

@ApiTags('Endereços')
@Controller('addresses')
export class AddressController {
    constructor(private readonly addressService: AddressService) { }

    @Get()
    @ApiOperation({ summary: 'Listar endereços', description: 'Retorna uma lista paginada de endereços cadastrados.' })
    @ApiQuery({ name: 'page', required: false, description: 'Número da página (padrão: 1)' })
    @ApiQuery({ name: 'limit', required: false, description: 'Itens por página (padrão: 10)' })
    @ApiQuery({ name: 'active', required: false, description: 'Filtrar por status ativo (true/false)' })
    @ApiResponse({ status: 200, description: 'Lista de endereços recuperada com sucesso.' })
    async findAll(
        @Query('page') page: number,
        @Query('limit') limit: number,
        @Query('active') active: string,
    ) {
        return this.addressService.findAll(page, limit, active);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Buscar endereço por ID', description: 'Retorna os detalhes de um endereço específico.' })
    @ApiParam({ name: 'id', description: 'ID único do endereço' })
    @ApiResponse({ status: 200, description: 'Endereço encontrado.' })
    @ApiResponse({ status: 404, description: 'Endereço não encontrado.' })
    async findOne(@Param('id') id: string) {
        return this.addressService.findOne(id);
    }

    @Post()
    @ApiOperation({ summary: 'Criar novo endereço', description: 'Cadastra um novo endereço vinculado a um Address Master.' })
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                addressMasterId: { type: 'string', example: 'uuid-do-master' },
                numero: { type: 'string', example: '123' },
                complemento: { type: 'string', example: 'Apto 101' },
                apelido: { type: 'string', example: 'Casa' }
            },
            required: ['addressMasterId', 'numero']
        }
    })
    @ApiResponse({ status: 201, description: 'Endereço criado com sucesso.' })
    async create(@Body() body: { addressMasterId: string; numero: string; complemento?: string; apelido?: string }) {
        return this.addressService.create(body);
    }

    @Put(':id')
    @ApiOperation({ summary: 'Atualizar endereço', description: 'Atualiza os dados de um endereço existente.' })
    @ApiParam({ name: 'id', description: 'ID do endereço a ser atualizado' })
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                addressMasterId: { type: 'string', example: 'uuid-do-master' },
                numero: { type: 'string', example: '123' },
                complemento: { type: 'string', example: 'Apto 101' },
                apelido: { type: 'string', example: 'Casa' }
            }
        }
    })
    @ApiResponse({ status: 200, description: 'Endereço atualizado com sucesso.' })
    async update(
        @Param('id') id: string,
        @Body() body: { addressMasterId?: string; numero?: string; complemento?: string; apelido?: string }
    ) {
        return this.addressService.update(id, body);
    }

    @Patch(':id/status')
    @ApiOperation({ summary: 'Alterar status', description: 'Ativa ou desativa um endereço.' })
    @ApiParam({ name: 'id', description: 'ID do endereço' })
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                ativo: { type: 'boolean', example: true }
            },
            required: ['ativo']
        }
    })
    @ApiResponse({ status: 200, description: 'Status atualizado com sucesso.' })
    async setStatus(
        @Param('id') id: string,
        @Body() body: { ativo: boolean }
    ) {
        return this.addressService.setStatus(id, body.ativo);
    }
}
