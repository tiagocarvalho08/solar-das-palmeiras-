import { Controller, Get, Post, Param, Query, Body } from '@nestjs/common';
import { ApisService } from './apis.service';

@Controller('apis')
export class ApisController {
    constructor(private readonly apisService: ApisService) { }

    @Get()
    async findAll() {
        return this.apisService.findAll();
    }

    @Post('sync')
    async syncAll() {
        // Trigger sync for all modules (placeholder - needs access to ModulesService or manual trigger)
        // For now, let's just log and return OK. 
        // Better: implement specialized sync in ApisService.
        return { message: 'Sincronização iniciada' };
    }

    @Get('search')
    async search(@Query('q') query: string) {
        return this.apisService.search(query);
    }

    @Get(':id')
    async findOne(@Param('id') id: string) {
        return this.apisService.findOne(id);
    }

    @Post(':apiId/endpoints/:endpointId/test')
    async test(
        @Param('apiId') apiId: string,
        @Param('endpointId') endpointId: string,
        @Body() payload: { parameters: any, headers: any, body: any }
    ) {
        return this.apisService.execute(apiId, endpointId, payload);
    }
}
