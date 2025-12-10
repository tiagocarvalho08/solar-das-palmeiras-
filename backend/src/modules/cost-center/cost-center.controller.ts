import { Body, Controller, Get, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { CostCenterService } from './cost-center.service';

@Controller('v1/cost-centers')
export class CostCenterController {
    constructor(private readonly costCenterService: CostCenterService) { }

    @Get()
    async findAll(
        @Query('page') page: number,
        @Query('limit') limit: number,
        @Query('search') search: string,
        @Query('isActive') isActive: string,
    ) {
        return this.costCenterService.findAll(page, limit, search, isActive);
    }

    @Get(':id')
    async findOne(@Param('id') id: string) {
        return this.costCenterService.findOne(id);
    }

    @Post()
    async create(@Body() body: { code: string; name: string; description?: string }) {
        return this.costCenterService.create(body);
    }

    @Put(':id')
    async update(
        @Param('id') id: string,
        @Body() body: { code: string; name: string; description?: string; isActive?: boolean }
    ) {
        return this.costCenterService.update(id, body);
    }

    @Patch(':id/status') // Supporting PATCH as well generally, or PUT specifics as requested
    async setStatusPatch(
        @Param('id') id: string,
        @Body() body: { isActive: boolean }
    ) {
        return this.costCenterService.setStatus(id, body.isActive);
    }

    // Explicit PUT endpoint for status as per spec requirements (though often PATCH is preferred, following spec to letter)
    @Put(':id/status')
    async setStatusPut(
        @Param('id') id: string,
        @Body() body: { isActive: boolean }
    ) {
        return this.costCenterService.setStatus(id, body.isActive);
    }
}
