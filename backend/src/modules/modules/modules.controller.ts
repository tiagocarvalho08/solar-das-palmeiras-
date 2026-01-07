import { Controller, Get, Param, NotFoundException } from '@nestjs/common';
import { ModulesService } from './modules.service';

@Controller('modules')
export class ModulesController {
    constructor(private readonly modulesService: ModulesService) { }

    @Get()
    findAll() {
        return this.modulesService.findAll();
    }

    @Get('recent')
    findRecent() {
        return this.modulesService.findRecent();
    }

    @Get(':key')
    async findOne(@Param('key') key: string) {
        const module = await this.modulesService.findOneByKey(key);
        if (!module) {
            throw new NotFoundException(`Module with key ${key} not found`);
        }
        return module;
    }
}
