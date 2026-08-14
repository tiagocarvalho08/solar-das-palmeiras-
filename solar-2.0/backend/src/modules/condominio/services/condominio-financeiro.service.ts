import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CondominioDespesa, DespesaStatus } from '../entities/condominio-despesa.entity';
import { CondominioReserva } from '../entities/condominio-reserva.entity';
import { AuditService } from '../../audit/audit.service';

export interface CreateDespesaDto {
    title: string;
    category: string;
    amount: number;
    dueDate: string;
    status?: DespesaStatus;
    isUrgent?: boolean;
    paidBy?: string;
    propertyName?: string;
    notes?: string;
}

@Injectable()
export class CondominioFinanceiroService {
    constructor(
        @InjectRepository(CondominioDespesa)
        private readonly despesaRepo: Repository<CondominioDespesa>,
        @InjectRepository(CondominioReserva)
        private readonly reservaRepo: Repository<CondominioReserva>,
        private readonly auditService: AuditService
    ) {}

    async getDashboardMetrics() {
        const reservas = await this.reservaRepo.find();
        const despesas = await this.despesaRepo.find();

        const totalFaturamentoBruto = reservas.reduce((acc, r) => acc + Number(r.totalAmount || 0), 0);
        const totalRecebido = reservas.reduce((acc, r) => acc + Number(r.downPaymentAmount || 0), 0);
        const totalSaldoPendente = reservas.reduce((acc, r) => acc + Number(r.pendingBalance || 0), 0);
        const totalTaxasLimpeza = reservas.reduce((acc, r) => acc + Number(r.cleaningFee || 0), 0);

        const contasPagas = despesas.filter(d => d.status === DespesaStatus.PAGA).reduce((acc, d) => acc + Number(d.amount || 0), 0);
        const contasAPagar = despesas.filter(d => d.status === DespesaStatus.A_PAGAR).reduce((acc, d) => acc + Number(d.amount || 0), 0);
        const despesasUrgentesCount = despesas.filter(d => d.status === DespesaStatus.A_PAGAR && d.isUrgent).length;

        const lucroLiquidoReal = totalFaturamentoBruto - contasPagas;
        const saudeCaixaPercentual = totalFaturamentoBruto > 0 ? (totalRecebido / totalFaturamentoBruto) * 100 : 0;

        return {
            totalFaturamentoBruto,
            totalRecebido,
            totalSaldoPendente,
            totalTaxasLimpeza,
            contasPagas,
            contasAPagar,
            despesasUrgentesCount,
            lucroLiquidoReal,
            saudeCaixaPercentual: Number(saudeCaixaPercentual.toFixed(1)),
            reservasCount: reservas.length,
            despesasCount: despesas.length
        };
    }

    async findAllDespesas(): Promise<CondominioDespesa[]> {
        return this.despesaRepo.find({ order: { dueDate: 'ASC' } });
    }

    async createDespesa(dto: CreateDespesaDto): Promise<CondominioDespesa> {
        const despesa = this.despesaRepo.create({
            title: dto.title,
            category: dto.category,
            amount: dto.amount,
            dueDate: new Date(dto.dueDate),
            status: dto.status || DespesaStatus.A_PAGAR,
            isUrgent: dto.isUrgent || false,
            paidBy: dto.paidBy,
            propertyName: dto.propertyName || 'Solar das Palmeiras',
            notes: dto.notes
        });

        const saved = await this.despesaRepo.save(despesa);
        await this.auditService.registerEvent({
            operation: 'CONDOMINIO_DESPESA_CREATE',
            moduleName: 'condominio',
            detail: { table: 'condominio_despesas', recordId: saved.id, title: saved.title, amount: saved.amount }
        });

        return saved;
    }

    async updateDespesa(id: string, dto: Partial<CreateDespesaDto>): Promise<CondominioDespesa> {
        const despesa = await this.despesaRepo.findOne({ where: { id } });
        if (!despesa) {
            throw new NotFoundException(`Despesa ${id} não encontrada`);
        }
        if (dto.title) despesa.title = dto.title;
        if (dto.category) despesa.category = dto.category;
        if (dto.amount !== undefined) despesa.amount = dto.amount;
        if (dto.dueDate) despesa.dueDate = new Date(dto.dueDate);
        if (dto.status) despesa.status = dto.status;
        if (dto.isUrgent !== undefined) despesa.isUrgent = dto.isUrgent;
        if (dto.paidBy) despesa.paidBy = dto.paidBy;

        const updated = await this.despesaRepo.save(despesa);
        await this.auditService.registerEvent({
            operation: 'CONDOMINIO_DESPESA_UPDATE',
            moduleName: 'condominio',
            detail: { table: 'condominio_despesas', recordId: updated.id, status: updated.status }
        });

        return updated;
    }

    async generateCsvUtf8Bom(): Promise<string> {
        const reservas = await this.reservaRepo.find({ order: { checkInDate: 'DESC' } });
        const bom = '\uFEFF';
        let csv = `${bom}Data CheckIn;Hóspede;Telefone;Status;Faturamento;Entrada;Saldo Pendente;Vendedor\n`;

        for (const r of reservas) {
            const dataStr = new Date(r.checkInDate).toLocaleDateString('pt-BR');
            const totalStr = Number(r.totalAmount).toFixed(2).replace('.', ',');
            const entrStr = Number(r.downPaymentAmount).toFixed(2).replace('.', ',');
            const pendStr = Number(r.pendingBalance).toFixed(2).replace('.', ',');
            csv += `${dataStr};${r.guestName};${r.guestPhone};${r.status};${totalStr};${entrStr};${pendStr};${r.sellerName}\n`;
        }

        return csv;
    }
}
