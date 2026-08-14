import { Controller, Get, Post, Put, Body, Param, Header, Res } from '@nestjs/common';
import { Response } from 'express';
import { CondominioFinanceiroService, CreateDespesaDto } from '../services/condominio-financeiro.service';
import { CondominioDespesa } from '../entities/condominio-despesa.entity';

@Controller('v1/condominio/financeiro')
export class CondominioFinanceiroController {
    constructor(private readonly financeiroService: CondominioFinanceiroService) {}

    @Get('metrics')
    async getMetrics() {
        return this.financeiroService.getDashboardMetrics();
    }

    @Get('despesas')
    async findAllDespesas(): Promise<CondominioDespesa[]> {
        return this.financeiroService.findAllDespesas();
    }

    @Post('despesas')
    async createDespesa(@Body() dto: CreateDespesaDto): Promise<CondominioDespesa> {
        return this.financeiroService.createDespesa(dto);
    }

    @Put('despesas/:id')
    async updateDespesa(@Param('id') id: string, @Body() dto: Partial<CreateDespesaDto>): Promise<CondominioDespesa> {
        return this.financeiroService.updateDespesa(id, dto);
    }

    @Get('export-csv')
    @Header('Content-Type', 'text/csv; charset=utf-8')
    @Header('Content-Disposition', 'attachment; filename="Relatorio_Financeiro_Solar_Palmeiras.csv"')
    async exportCsv(@Res() res: Response) {
        const csv = await this.financeiroService.generateCsvUtf8Bom();
        res.send(csv);
    }
}
