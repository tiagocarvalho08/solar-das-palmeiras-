import { Controller, Get, Post, Put, Delete, Body, Param, Query } from '@nestjs/common';
import { OrganizationalUnitService } from './organizational-unit.service';
import { OrganizationalUnit } from './organizational-unit.entity';

@Controller('v1/organizational-units')
export class OrganizationalUnitController {
    constructor(private readonly ouService: OrganizationalUnitService) { }

    @Get()
    findAll(
        @Query('page') page: number,
        @Query('limit') limit: number,
        @Query('search') search: string,
        @Query('parentId') parentId: string,
        @Query('validAt') validAt: string,
    ) {
        return this.ouService.findAll(page, limit, search, parentId, validAt);
    }

    @Get('tree')
    getTree() {
        return this.ouService.getTree();
    }

    @Get(':id')
    findOne(@Param('id') id: string) {
        return this.ouService.findOne(id);
    }

    @Post()
    create(@Body() body: Partial<OrganizationalUnit>) {
        return this.ouService.create(body);
    }

    @Put(':id')
    update(@Param('id') id: string, @Body() body: Partial<OrganizationalUnit>) {
        return this.ouService.update(id, body);
    }

    @Delete(':id')
    remove(@Param('id') id: string) {
        return this.ouService.remove(id);
    }
}
