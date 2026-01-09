import { Body, Controller, Get, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { CostCenterService } from './cost-center.service';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam, ApiBody } from '@nestjs/swagger';

@ApiTags('Centros de Custo')
@Controller('v1/cost-centers')
export class CostCenterController {
    constructor(private readonly costCenterService: CostCenterService) { }

    @Get()
    @ApiOperation({ summary: 'Listar centros de custo', description: 'Retorna uma lista paginada de centros de custo.' })
    @ApiQuery({ name: 'page', required: false, description: 'Número da página' })
    @ApiQuery({ name: 'limit', required: false, description: 'Itens por página' })
    @ApiQuery({ name: 'search', required: false, description: 'Termo de busca' })
    @ApiQuery({ name: 'isActive', required: false, description: 'Filtrar por status ativo' })
    @ApiResponse({ status: 200, description: 'Lista recuperada com sucesso.' })
    async findAll(
        @Query('page') page: number,
        @Query('limit') limit: number,
        @Query('search') search: string,
        @Query('isActive') isActive: string,
    ) {
        return this.costCenterService.findAll(page, limit, search, isActive);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Buscar centro de custo', description: 'Retorna detalhes de um centro de custo específico.' })
    @ApiParam({ name: 'id', description: 'ID do centro de custo' })
    @ApiResponse({ status: 200, description: 'Centro de custo encontrado.' })
    @ApiResponse({ status: 404, description: 'Centro de custo não encontrado.' })
    async findOne(@Param('id') id: string) {
        return this.costCenterService.findOne(id);
    }

    @Post()
    @ApiOperation({ summary: 'Criar centro de custo', description: 'Cadastra um novo centro de custo.' })
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                code: { type: 'string', example: 'CC-001' },
                name: { type: 'string', example: 'Recursos Humanos' },
                description: { type: 'string', example: 'Departamento de RH' }
            },
            required: ['code', 'name']
        }
    })
    @ApiResponse({ status: 201, description: 'Centro de custo criado.' })
    async create(@Body() body: { code: string; name: string; description?: string }) {
        return this.costCenterService.create(body);
    }

    @Put(':id')
    @ApiOperation({ summary: 'Atualizar centro de custo', description: 'Atualiza dados de um centro de custo.' })
    @ApiParam({ name: 'id', description: 'ID do centro de custo' })
    @ApiBody({
        schema: {
            type: 'object',
            properties: {
                code: { type: 'string', example: 'CC-001' },
                name: { type: 'string', example: 'Recursos Humanos' },
                description: { type: 'string', example: 'Departamento de RH e Depto Pessoal' },
                isActive: { type: 'boolean', example: true }
            }
        }
    })
    @ApiResponse({ status: 200, description: 'Atualizado com sucesso.' })
    async update(
        @Param('id') id: string,
        @Body() body: { code: string; name: string; description?: string; isActive?: boolean }
    ) {
        return this.costCenterService.update(id, body);
    }

    @Patch(':id/status')
    @ApiOperation({ summary: 'Alterar status (Patch)', description: 'Ativa ou desativa um centro de custo via PATCH.' })
    @ApiParam({ name: 'id', description: 'ID do centro de custo' })
    @ApiBody({ schema: { type: 'object', properties: { isActive: { type: 'boolean', example: false } } } })
    async setStatusPatch(
        @Param('id') id: string,
        @Body() body: { isActive: boolean }
    ) {
        return this.costCenterService.setStatus(id, body.isActive);
    }

    @Put(':id/status')
    @ApiOperation({ summary: 'Alterar status (Put)', description: 'Ativa ou desativa um centro de custo via PUT.' })
    @ApiParam({ name: 'id', description: 'ID do centro de custo' })
    @ApiBody({ schema: { type: 'object', properties: { isActive: { type: 'boolean', example: true } } } })
    async setStatusPut(
        @Param('id') id: string,
        @Body() body: { isActive: boolean }
    ) {
        return this.costCenterService.setStatus(id, body.isActive);
    }
}
