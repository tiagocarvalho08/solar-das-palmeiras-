import { Body, Controller, Get, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { AddressService } from './address.service';

@Controller('addresses')
export class AddressController {
    constructor(private readonly addressService: AddressService) { }

    @Get()
    async findAll(
        @Query('page') page: number,
        @Query('limit') limit: number,
        @Query('active') active: string,
    ) {
        return this.addressService.findAll(page, limit, active);
    }

    @Get(':id')
    async findOne(@Param('id') id: string) {
        return this.addressService.findOne(id);
    }

    @Post()
    async create(@Body() body: { addressMasterId: string; numero: string; complemento?: string; apelido?: string }) {
        return this.addressService.create(body);
    }

    @Put(':id')
    async update(
        @Param('id') id: string,
        @Body() body: { addressMasterId?: string; numero?: string; complemento?: string; apelido?: string }
    ) {
        return this.addressService.update(id, body);
    }

    @Patch(':id/status')
    async setStatus(
        @Param('id') id: string,
        @Body() body: { ativo: boolean }
    ) {
        return this.addressService.setStatus(id, body.ativo);
    }
}
