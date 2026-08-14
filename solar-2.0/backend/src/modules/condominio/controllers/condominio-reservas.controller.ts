import { Controller, Get, Post, Put, Delete, Body, Param } from '@nestjs/common';
import { CondominioReservaService, CreateReservaDto } from '../services/condominio-reserva.service';
import { CondominioReserva } from '../entities/condominio-reserva.entity';

@Controller('v1/condominio/reservas')
export class CondominioReservasController {
    constructor(private readonly reservaService: CondominioReservaService) {}

    @Get()
    async findAll(): Promise<CondominioReserva[]> {
        return this.reservaService.findAll();
    }

    @Get(':id')
    async findOne(@Param('id') id: string): Promise<CondominioReserva> {
        return this.reservaService.findOne(id);
    }

    @Post()
    async create(@Body() dto: CreateReservaDto): Promise<CondominioReserva> {
        return this.reservaService.create(dto);
    }

    @Put(':id')
    async update(@Param('id') id: string, @Body() dto: Partial<CreateReservaDto>): Promise<CondominioReserva> {
        return this.reservaService.update(id, dto);
    }

    @Delete(':id')
    async remove(@Param('id') id: string): Promise<{ message: string }> {
        await this.reservaService.remove(id);
        return { message: 'Reserva removida com sucesso' };
    }
}
