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

    // --- Hierarchy ---

    @Put(':id/manager')
    async setManager(@Param('id') id: string, @Body() body: { managerId: string }) {
        return this.ouService.setManager(id, body.managerId);
    }

    @Get(':id/users')
    async getUsers(@Param('id') id: string) {
        return this.ouService.getUsers(id);
    }

    @Post(':id/users')
    async addUsers(@Param('id') id: string, @Body() body: { userIds: string[] }) {
        return this.ouService.addUsers(id, body.userIds);
    }

    @Delete(':id/users')
    async removeUsers(@Param('id') id: string, @Body() body: { userIds: string[] }) {
        return this.ouService.removeUsers(id, body.userIds);
    }
}
