import { Controller, Get, Post, Put, Body, Param, Query, Res, HttpStatus } from '@nestjs/common';
import { FlvStoreOrdersService } from '../services/flv-store-orders.service';
import { UpdateStoreOrderItemDto } from '../dto/order.dto';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import type { Response } from 'express';

@ApiTags('FLV - Pedidos de Lojas (Gestor)')
@Controller('flv/store-orders')
export class FlvStoreOrdersController {
    constructor(private readonly flvStoreOrdersService: FlvStoreOrdersService) {}

    @Get()
    @ApiOperation({ summary: 'Obter ou criar o pedido de uma loja para um ciclo' })
    async findOrder(
        @Query('cycleId') cycleId: string,
        @Query('storeId') storeId: string
    ) {
        return this.flvStoreOrdersService.findOrCreateOrder(cycleId, storeId);
    }

    @Put('items/:id')
    @ApiOperation({ summary: 'Atualizar quantidade e status de um item do pedido' })
    async updateItem(
        @Param('id') id: string,
        @Body() dto: UpdateStoreOrderItemDto
    ) {
        return this.flvStoreOrdersService.updateOrderItem(id, dto);
    }

    @Post(':id/finalize')
    @ApiOperation({ summary: 'Finalizar e fechar o pedido do gestor' })
    async finalize(@Param('id') id: string) {
        return this.flvStoreOrdersService.finalizeOrder(id);
    }

    @Post(':id/recalculate-suggestions')
    @ApiOperation({ summary: 'Recalcular sugestões pendentes de uma loja no ciclo' })
    async recalculateSuggestions(@Param('id') id: string) {
        return this.flvStoreOrdersService.recalculatePendingSuggestions(id);
    }

    @Get('projection/:storeId/:productId')
    @ApiOperation({ summary: 'Obter projeção de estoque/consumo para gráfico' })
    async getProjection(
        @Param('storeId') storeId: string,
        @Param('productId') productId: string
    ) {
        return this.flvStoreOrdersService.getProductProjection(storeId, productId);
    }

    @Get('stock/:storeId/template')
    @ApiOperation({ summary: 'Baixar template JSON do estoque atual da loja' })
    async getStoreStockTemplate(
        @Param('storeId') storeId: string,
        @Res() res: Response
    ) {
        const template = await this.flvStoreOrdersService.getStoreStockTemplate(storeId);
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', 'attachment; filename="estoque_atual_template.json"');
        return res.status(HttpStatus.OK).json(template);
    }

    @Get('stock/:storeId/export')
    @ApiOperation({ summary: 'Exportar estoque atual da loja em JSON' })
    async exportStoreStock(
        @Param('storeId') storeId: string,
        @Res() res: Response
    ) {
        const data = await this.flvStoreOrdersService.exportStoreStock(storeId);
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', 'attachment; filename="estoque_atual_export.json"');
        return res.status(HttpStatus.OK).json(data);
    }

    @Post('stock/:storeId/import')
    @ApiOperation({ summary: 'Importar estoque atual da loja a partir de um array JSON' })
    async importStoreStock(
        @Param('storeId') storeId: string,
        @Body() data: any[]
    ) {
        return this.flvStoreOrdersService.importStoreStock(storeId, data);
    }

    @Put('stock/:storeId')
    @ApiOperation({ summary: 'Atualizar estoque atual dos produtos da loja' })
    async updateStoreStock(
        @Param('storeId') storeId: string,
        @Body() data: any[]
    ) {
        return this.flvStoreOrdersService.updateStoreStock(storeId, data);
    }

    @Get('stock/:storeId')
    @ApiOperation({ summary: 'Obter estoque atual dos produtos por loja' })
    async getStoreStock(@Param('storeId') storeId: string) {
        return this.flvStoreOrdersService.getStoreStock(storeId);
    }

    @Get('history/:storeId/template')
    @ApiOperation({ summary: 'Baixar template JSON do histórico de consumo da loja' })
    async getStoreConsumptionHistoryTemplate(
        @Param('storeId') storeId: string,
        @Res() res: Response
    ) {
        const template = await this.flvStoreOrdersService.getStoreConsumptionHistoryTemplate(storeId);
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', 'attachment; filename="historico_consumo_template.json"');
        return res.status(HttpStatus.OK).json(template);
    }

    @Get('history/:storeId/export')
    @ApiOperation({ summary: 'Exportar histórico de consumo da loja em JSON' })
    async exportStoreConsumptionHistory(
        @Param('storeId') storeId: string,
        @Res() res: Response
    ) {
        const data = await this.flvStoreOrdersService.exportStoreConsumptionHistory(storeId);
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', 'attachment; filename="historico_consumo_export.json"');
        return res.status(HttpStatus.OK).json(data);
    }

    @Post('history/:storeId/import')
    @ApiOperation({ summary: 'Importar histórico de consumo da loja a partir de um array JSON' })
    async importStoreConsumptionHistory(
        @Param('storeId') storeId: string,
        @Body() data: any[]
    ) {
        return this.flvStoreOrdersService.importStoreConsumptionHistory(storeId, data);
    }

    @Get('history/:storeId')
    @ApiOperation({ summary: 'Obter histórico de consumo de produtos por loja' })
    async getStoreConsumptionHistory(@Param('storeId') storeId: string) {
        return this.flvStoreOrdersService.getStoreConsumptionHistory(storeId);
    }
}
