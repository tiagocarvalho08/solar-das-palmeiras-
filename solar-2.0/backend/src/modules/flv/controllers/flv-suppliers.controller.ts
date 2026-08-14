import { Controller, Get, Post, Delete, Body, Param, Query, Res, HttpStatus, HttpCode } from '@nestjs/common';
import { FlvSuppliersService } from '../services/flv-suppliers.service';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import type { Response } from 'express';

@ApiTags('FLV - Fornecedores')
@Controller('flv/suppliers')
export class FlvSuppliersController {
    constructor(private readonly flvSuppliersService: FlvSuppliersService) {}

    @Get()
    @ApiOperation({ summary: 'Listar fornecedores FLV' })
    async findAll(@Query('q') q?: string) {
        return this.flvSuppliersService.findAll(q);
    }

    @Get('template')
    @ApiOperation({ summary: 'Baixar template JSON modelo' })
    async getTemplate(@Res() res: Response) {
        const template = await this.flvSuppliersService.getTemplateJson();
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', 'attachment; filename="fornecedores_template.json"');
        return res.status(HttpStatus.OK).json(template);
    }

    @Get('export')
    @ApiOperation({ summary: 'Exportar todos os fornecedores em formato JSON' })
    async export(@Res() res: Response) {
        const data = await this.flvSuppliersService.exportJson();
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', 'attachment; filename="fornecedores_export.json"');
        return res.status(HttpStatus.OK).json(data);
    }

    @Post('import')
    @ApiOperation({ summary: 'Importar fornecedores a partir de um array JSON' })
    async import(@Body() data: any[]) {
        return this.flvSuppliersService.importJson(data);
    }

    @Delete(':id')
    @HttpCode(HttpStatus.NO_CONTENT)
    @ApiOperation({ summary: 'Inativar fornecedor FLV por ID' })
    @ApiResponse({ status: 204, description: 'Fornecedor inativado com sucesso' })
    async remove(@Param('id') id: string) {
        return this.flvSuppliersService.remove(id);
    }
}
