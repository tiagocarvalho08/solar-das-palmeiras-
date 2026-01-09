import { Body, Controller, Get, Param, Patch, Post, Put, Query, Res, HttpCode } from '@nestjs/common';
import { CostCenterService } from './cost-center.service';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam, ApiBody, ApiHeader } from '@nestjs/swagger';
import { PaginationDto } from '../../common/dto/pagination.dto';
import type { Response } from 'express';

@ApiTags('Centros de Custo')
@Controller('cost-centers')
export class CostCenterController {
    constructor(private readonly costCenterService: CostCenterService) { }

    @Get()
    @ApiOperation({ summary: 'Listar centros de custo', description: 'Retorna uma lista paginada de centros de custo.' })
    @ApiResponse({ status: 200, description: 'Lista recuperada com sucesso.' })
    async findAll(@Query() paginationDto: PaginationDto) {
        return this.costCenterService.findAll(paginationDto);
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
    @ApiHeader({ name: 'Location', description: 'URI do novo recurso' })
    async create(@Body() body: { code: string; name: string; description?: string }, @Res({ passthrough: true }) res: Response) {
        const result = await this.costCenterService.create(body);
        res.header('Location', `/api/v1/cost-centers/${result.id}`);
        return result;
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
