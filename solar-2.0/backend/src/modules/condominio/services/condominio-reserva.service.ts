import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CondominioReserva, ReservaStatus } from '../entities/condominio-reserva.entity';
import { AuditService } from '../../audit/audit.service';

export interface CreateReservaDto {
    guestName: string;
    guestPhone: string;
    guestCpf?: string;
    checkInDate: string;
    checkOutDate: string;
    dailyRate: number;
    cleaningFee?: number;
    extraFees?: number;
    downPaymentAmount?: number;
    sellerName: string;
    propertyId?: string;
    status?: ReservaStatus;
}

@Injectable()
export class CondominioReservaService {
    constructor(
        @InjectRepository(CondominioReserva)
        private readonly reservaRepo: Repository<CondominioReserva>,
        private readonly auditService: AuditService
    ) {}

    async findAll(): Promise<CondominioReserva[]> {
        return this.reservaRepo.find({
            order: { checkInDate: 'DESC' }
        });
    }

    async findOne(id: string): Promise<CondominioReserva> {
        const reserva = await this.reservaRepo.findOne({ where: { id } });
        if (!reserva) {
            throw new NotFoundException(`Reserva ${id} não encontrada`);
        }
        return reserva;
    }

    async create(dto: CreateReservaDto): Promise<CondominioReserva> {
        const dIn = new Date(dto.checkInDate);
        const dOut = new Date(dto.checkOutDate);

        if (dOut <= dIn) {
            throw new BadRequestException('A data de Check-Out deve ser posterior à data de Check-In.');
        }

        const nightsCount = Math.max(1, Math.round((dOut.getTime() - dIn.getTime()) / (1000 * 60 * 60 * 24)));
        const dailyRate = dto.dailyRate || 480.00;
        const cleaningFee = dto.cleaningFee !== undefined ? dto.cleaningFee : 150.00;
        const extraFees = dto.extraFees || 0.00;
        const totalAmount = (nightsCount * dailyRate) + cleaningFee + extraFees;
        const downPaymentAmount = dto.downPaymentAmount || 0.00;
        const pendingBalance = Math.max(0, totalAmount - downPaymentAmount);

        let status = dto.status || ReservaStatus.PENDENTE;
        if (pendingBalance === 0) {
            status = ReservaStatus.QUITADO;
        } else if (downPaymentAmount > 0) {
            status = ReservaStatus.PARCIAL;
        }

        const reserva = this.reservaRepo.create({
            guestName: dto.guestName,
            guestPhone: dto.guestPhone,
            guestCpf: dto.guestCpf,
            checkInDate: dIn,
            checkOutDate: dOut,
            nightsCount,
            dailyRate,
            cleaningFee,
            extraFees,
            totalAmount,
            downPaymentAmount,
            pendingBalance,
            status,
            sellerName: dto.sellerName,
            propertyId: dto.propertyId
        });

        const saved = await this.reservaRepo.save(reserva);
        await this.auditService.registerEvent({
            operation: 'CONDOMINIO_RESERVA_CREATE',
            moduleName: 'condominio',
            detail: { table: 'condominio_reservas', recordId: saved.id, guestName: saved.guestName, totalAmount: saved.totalAmount }
        });

        return saved;
    }

    async update(id: string, dto: Partial<CreateReservaDto>): Promise<CondominioReserva> {
        const reserva = await this.findOne(id);
        
        if (dto.guestName) reserva.guestName = dto.guestName;
        if (dto.guestPhone) reserva.guestPhone = dto.guestPhone;
        if (dto.sellerName) reserva.sellerName = dto.sellerName;
        if (dto.dailyRate !== undefined) reserva.dailyRate = dto.dailyRate;
        if (dto.cleaningFee !== undefined) reserva.cleaningFee = dto.cleaningFee;
        if (dto.extraFees !== undefined) reserva.extraFees = dto.extraFees;
        if (dto.downPaymentAmount !== undefined) reserva.downPaymentAmount = dto.downPaymentAmount;

        if (dto.checkInDate || dto.checkOutDate) {
            const dIn = new Date(dto.checkInDate || reserva.checkInDate);
            const dOut = new Date(dto.checkOutDate || reserva.checkOutDate);
            reserva.checkInDate = dIn;
            reserva.checkOutDate = dOut;
            reserva.nightsCount = Math.max(1, Math.round((dOut.getTime() - dIn.getTime()) / (1000 * 60 * 60 * 24)));
        }

        reserva.totalAmount = (reserva.nightsCount * reserva.dailyRate) + reserva.cleaningFee + reserva.extraFees;
        reserva.pendingBalance = Math.max(0, reserva.totalAmount - reserva.downPaymentAmount);

        if (dto.status) {
            reserva.status = dto.status;
        } else {
            if (reserva.pendingBalance === 0) reserva.status = ReservaStatus.QUITADO;
            else if (reserva.downPaymentAmount > 0) reserva.status = ReservaStatus.PARCIAL;
        }

        const updated = await this.reservaRepo.save(reserva);
        await this.auditService.registerEvent({
            operation: 'CONDOMINIO_RESERVA_UPDATE',
            moduleName: 'condominio',
            detail: { table: 'condominio_reservas', recordId: updated.id, status: updated.status }
        });

        return updated;
    }

    async remove(id: string): Promise<void> {
        const reserva = await this.findOne(id);
        await this.reservaRepo.softRemove(reserva);
        await this.auditService.registerEvent({
            operation: 'CONDOMINIO_RESERVA_DELETE',
            moduleName: 'condominio',
            detail: { table: 'condominio_reservas', recordId: id, guestName: reserva.guestName }
        });
    }
}
