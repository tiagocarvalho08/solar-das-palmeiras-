import { Controller, Get, Post, Body, Patch, Param, Delete, Query, Res, HttpCode } from '@nestjs/common';
import { PositionsService } from './positions.service';
import { CreatePositionDto } from './dto/create-position.dto';
import { UpdatePositionDto } from './dto/update-position.dto';
import { ApiTags, ApiOperation, ApiResponse, ApiQuery, ApiParam, ApiBody, ApiHeader } from '@nestjs/swagger';
import { PaginationDto } from '../../common/dto/pagination.dto';
import type { Response } from 'express';

@ApiTags('Cargos')
@Controller({ path: 'positions', version: '1' })
export class PositionsController {
    constructor(private readonly positionsService: PositionsService) { }

    @Post()
    @ApiOperation({ summary: 'Criar cargo', description: 'Cadastra um novo cargo com seus detalhes e itens.' })
    @ApiBody({ type: CreatePositionDto })
    @ApiResponse({ status: 201, description: 'Cargo criado com sucesso.' })
    @ApiHeader({ name: 'Location', description: 'URI do novo recurso' })
    async create(@Body() createPositionDto: CreatePositionDto, @Res({ passthrough: true }) res: Response) {
        const result = await this.positionsService.create(createPositionDto);
        res.header('Location', `/api/v1/positions/${result.id}`);
        return result;
    }

    @Get()
    @ApiOperation({ summary: 'Listar cargos', description: 'Retorna a lista de cargos.' })
    @ApiResponse({ status: 200, description: 'Lista de cargos.' })
    findAll(@Query() paginationDto: PaginationDto) {
        return this.positionsService.findAll(paginationDto);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Buscar cargo por ID', description: 'Retorna os detalhes de um cargo específico.' })
    @ApiParam({ name: 'id', description: 'ID do cargo' })
    @ApiResponse({ status: 200, description: 'Cargo encontrado.' })
    findOne(@Param('id') id: string) {
        return this.positionsService.findOne(id);
    }

    @Patch(':id')
    @ApiOperation({ summary: 'Atualizar cargo', description: 'Atualiza os dados de um cargo existente.' })
    @ApiParam({ name: 'id', description: 'ID do cargo' })
    @ApiBody({ type: UpdatePositionDto })
    @ApiResponse({ status: 200, description: 'Atualizado com sucesso.' })
    update(@Param('id') id: string, @Body() updatePositionDto: UpdatePositionDto) {
        return this.positionsService.update(id, updatePositionDto);
    }

    @Delete(':id')
    @HttpCode(204)
    @ApiOperation({ summary: 'Remover cargo', description: 'Remove um cargo do sistema.' })
    @ApiParam({ name: 'id', description: 'ID do cargo' })
    @ApiResponse({ status: 204, description: 'Removido com sucesso.' })
    remove(@Param('id') id: string) {
        return this.positionsService.remove(id);
    }
}
