import { Controller, Get, Post, Query, UploadedFile, UseInterceptors, BadRequestException } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AddressMasterService } from './address-master.service';

@Controller('address-master')
export class AddressMasterController {
    constructor(private readonly addressMasterService: AddressMasterService) { }

    @Get()
    async findAll(
        @Query('page') page: number,
        @Query('limit') limit: number,
        @Query('search') search: string,
        @Query('cep') cep: string,
        @Query('active') active: string,
    ) {
        return this.addressMasterService.findAll(page, limit, search, cep, active);
    }

    @Get('by-cep')
    async findByCep(@Query('cep') cep: string) {
        if (!cep) throw new BadRequestException('CEP is required');
        return this.addressMasterService.findByCep(cep);
    }

    @Post('import/csv')
    @UseInterceptors(FileInterceptor('file'))
    async importCsv(@UploadedFile() file: any) { // Using 'any' to avoid strict type checks without @types/multer
        if (!file) {
            throw new BadRequestException('File is required');
        }
        return this.addressMasterService.importCsv(file.buffer);
    }
}
