import { Controller, Get, Post, Put, Body, Param, Query, UseInterceptors, UploadedFile, Res, HttpStatus } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { FlvPurchaseOrdersService } from '../services/flv-purchase-orders.service';
import { UpdatePurchaseOrderStatusDto } from '../dto/order.dto';
import { ApiTags, ApiOperation, ApiResponse, ApiConsumes } from '@nestjs/swagger';
import { Public } from '../../auth/public.decorator';
import type { Response } from 'express';

@ApiTags('FLV - Pedidos de Compra (Fornecedores / Consolidação)')
@Controller('flv/purchase-orders')
export class FlvPurchaseOrdersController {
    constructor(private readonly flvPurchaseOrdersService: FlvPurchaseOrdersService) {}

    @Get('consolidation')
    @ApiOperation({ summary: 'Obter consolidação de demandas por produto no ciclo' })
    async getConsolidation(@Query('cycleId') cycleId: string) {
        return this.flvPurchaseOrdersService.getConsolidation(cycleId);
    }

    @Get('consolidation/export')
    @ApiOperation({ summary: 'Exportar consolidação de demandas em formato Excel' })
    async exportConsolidation(
        @Query('cycleId') cycleId: string,
        @Res() res: Response
    ) {
        const buffer = await this.flvPurchaseOrdersService.exportConsolidationExcel(cycleId);
        res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        res.setHeader('Content-Disposition', `attachment; filename="consolidacao_ciclo_${cycleId}.xlsx"`);
        return res.status(HttpStatus.OK).send(buffer);
    }

    @Post('consolidation/import')
    @UseInterceptors(FileInterceptor('file'))
    @ApiConsumes('multipart/form-data')
    @ApiOperation({ summary: 'Importar consolidação e fornecedores via planilha Excel' })
    async importConsolidation(
        @Query('cycleId') cycleId: string,
        @UploadedFile() file: any
    ) {
        return this.flvPurchaseOrdersService.importConsolidationExcel(cycleId, file.buffer);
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

