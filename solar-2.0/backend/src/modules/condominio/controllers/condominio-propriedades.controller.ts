import { Controller, Get, Put, Body, Param } from '@nestjs/common';
import { CondominioPropriedadeService } from '../services/condominio-propriedade.service';
import { CondominioPropriedade } from '../entities/condominio-propriedade.entity';

@Controller('v1/condominio/propriedade')
export class CondominioPropriedadesController {
    constructor(private readonly propriedadeService: CondominioPropriedadeService) {}

    @Get()
    async getActive(): Promise<CondominioPropriedade> {
        return this.propriedadeService.findActive();
    }

    @Put(':id')
    async update(@Param('id') id: string, @Body() dto: Partial<CondominioPropriedade>): Promise<CondominioPropriedade> {
        return this.propriedadeService.update(id, dto);
    }
}
