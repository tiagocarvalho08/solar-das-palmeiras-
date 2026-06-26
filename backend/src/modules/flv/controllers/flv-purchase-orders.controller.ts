import { Controller, Get, Post, Put, Body, Param, Query } from '@nestjs/common';
import { FlvPurchaseOrdersService } from '../services/flv-purchase-orders.service';
import { UpdatePurchaseOrderStatusDto } from '../dto/order.dto';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { Public } from '../../auth/public.decorator';

@ApiTags('FLV - Pedidos de Compra (Fornecedores / Consolidação)')
@Controller('flv/purchase-orders')
export class FlvPurchaseOrdersController {
    constructor(private readonly flvPurchaseOrdersService: FlvPurchaseOrdersService) {}

    @Get('consolidation')
    @ApiOperation({ summary: 'Obter consolidação de demandas por produto no ciclo' })
    async getConsolidation(@Query('cycleId') cycleId: string) {
        return this.flvPurchaseOrdersService.getConsolidation(cycleId);
    }

    @Put('consolidation/supplier')
    @ApiOperation({ summary: 'Atualizar o fornecedor padrão de um produto no ciclo' })
    async updateProductSupplier(
        @Body() body: { cycleId: string; productId: string; supplierId: string }
    ) {
        return this.flvPurchaseOrdersService.updateProductSupplier(body.cycleId, body.productId, body.supplierId);
    }

    @Get('suppliers-summary')
    @ApiOperation({ summary: 'Obter resumo de pedidos agrupados por fornecedor' })
    async getSuppliersSummary(@Query('cycleId') cycleId: string) {
        return this.flvPurchaseOrdersService.getSuppliersSummary(cycleId);
    }

    @Post('generate')
    @ApiOperation({ summary: 'Confirmar e gerar pedido de compra para um fornecedor' })
    async generatePurchaseOrder(
        @Body() body: { cycleId: string; supplierId: string }
    ) {
        return this.flvPurchaseOrdersService.generatePurchaseOrder(body.cycleId, body.supplierId);
    }

    @Public()
    @Get('public/:token')
    @ApiOperation({ summary: 'Obter detalhes do pedido para o portal público do fornecedor' })
    async getPublicOrder(@Param('token') token: string) {
        return this.flvPurchaseOrdersService.getPublicOrder(token);
    }

    @Public()
    @Put('public/:id/status')
    @ApiOperation({ summary: 'Atualizar status do pedido pelo fornecedor' })
    async updateStatus(
        @Param('id') id: string,
        @Body() dto: UpdatePurchaseOrderStatusDto
    ) {
        return this.flvPurchaseOrdersService.updateStatus(id, dto.status);
    }
}
