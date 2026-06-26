import { Controller, Get, Post, Put, Delete, Body, Param, HttpCode, HttpStatus, Res } from '@nestjs/common';
import { FlvStoresService } from '../services/flv-stores.service';
import { CreateStoreDto, UpdateStoreDto } from '../dto/store.dto';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import type { Response } from 'express';

@ApiTags('FLV - Lojas')
@Controller('flv/stores')
export class FlvStoresController {
    constructor(private readonly flvStoresService: FlvStoresService) {}

    @Get()
    @ApiOperation({ summary: 'Listar todas as lojas FLV' })
    @ApiResponse({ status: 200, description: 'Lojas retornadas com sucesso' })
    async findAll() {
        return this.flvStoresService.findAll();
    }

    @Get('template')
    @ApiOperation({ summary: 'Baixar template JSON modelo de lojas' })
    async getTemplate(@Res() res: Response) {
        const template = await this.flvStoresService.getTemplateJson();
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', 'attachment; filename="lojas_template.json"');
        return res.status(HttpStatus.OK).json(template);
    }

    @Get('export')
    @ApiOperation({ summary: 'Exportar todas as lojas em formato JSON' })
    async export(@Res() res: Response) {
        const data = await this.flvStoresService.exportJson();
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', 'attachment; filename="lojas_export.json"');
        return res.status(HttpStatus.OK).json(data);
    }

    @Post('import')
    @ApiOperation({ summary: 'Importar lojas a partir de um array JSON' })
    async import(@Body() data: any[]) {
        return this.flvStoresService.importJson(data);
    }

    @Get(':id')
    @ApiOperation({ summary: 'Obter detalhes de uma loja FLV por ID' })
    @ApiResponse({ status: 200, description: 'Loja retornada com sucesso' })
    @ApiResponse({ status: 404, description: 'Loja não encontrada' })
    async findOne(@Param('id') id: string) {
        return this.flvStoresService.findOne(id);
    }

    @Post()
    @ApiOperation({ summary: 'Criar uma nova loja FLV' })
    @ApiResponse({ status: 201, description: 'Loja criada com sucesso' })
    async create(@Body() dto: CreateStoreDto) {
        return this.flvStoresService.create(dto);
    }

    @Put(':id')
    @ApiOperation({ summary: 'Atualizar uma loja FLV existente' })
    @ApiResponse({ status: 200, description: 'Loja atualizada com sucesso' })
    async update(@Param('id') id: string, @Body() dto: UpdateStoreDto) {
        return this.flvStoresService.update(id, dto);
    }

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({ summary: 'Excluir uma loja FLV por ID' })
    @ApiResponse({ status: 204, description: 'Loja excluída com sucesso' })
    async remove(@Param('id') id: string) {
        return this.flvStoresService.remove(id);
    }
}
