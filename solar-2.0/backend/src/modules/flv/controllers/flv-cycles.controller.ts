import { Controller, Get, Post, Body, Param, HttpStatus } from '@nestjs/common';
import { FlvCyclesService } from '../services/flv-cycles.service';
import { CreateCycleDto } from '../dto/order.dto';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';

@ApiTags('FLV - Ciclos de Compra')
@Controller('flv/cycles')
export class FlvCyclesController {
    constructor(private readonly flvCyclesService: FlvCyclesService) {}

    @Get('active')
    @ApiOperation({ summary: 'Obter o ciclo ativo atual' })
    async findActiveCycle() {
        return this.flvCyclesService.findActiveCycle();
    }

    @Get()
    @ApiOperation({ summary: 'Listar todos os ciclos de compra' })
    async findAll() {
        return this.flvCyclesService.findAll();
    }

    @Get(':id')
    @ApiOperation({ summary: 'Obter detalhes de um ciclo de compra por ID' })
    async findOne(@Param('id') id: string) {
        return this.flvCyclesService.findOne(id);
    }

    @Get(':id/dashboard')
    @ApiOperation({ summary: 'Obter painel de progresso das lojas no ciclo' })
    async getDashboard(@Param('id') id: string) {
        return this.flvCyclesService.getCycleDashboard(id);
    }

    @Post()
    @ApiOperation({ summary: 'Criar um novo ciclo de compra diário' })
    async create(@Body() dto: CreateCycleDto) {
        return this.flvCyclesService.createCycle(dto);
    }

    @Post(':id/conclude')
    @ApiOperation({ summary: 'Concluir compras do ciclo atual' })
    async conclude(@Param('id') id: string) {
        return this.flvCyclesService.concludeCycle(id);
    }

    @Post(':id/reopen')
    @ApiOperation({ summary: 'Reabrir ciclo de compra concluído' })
    async reopen(@Param('id') id: string) {
        return this.flvCyclesService.reopenCycle(id);
    }
}

