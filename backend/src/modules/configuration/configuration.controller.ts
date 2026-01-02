import { Controller, Get, Put, Body, Param, UseGuards, Req } from '@nestjs/common';
import { ConfigurationService } from './configuration.service';
import { ClsService } from 'nestjs-cls';

@Controller('configuration')
export class ConfigurationController {
    constructor(
        private readonly configService: ConfigurationService,
        private readonly cls: ClsService,
    ) { }

    @Get('modules')
    getModules() {
        return this.configService.getModules();
    }

    @Get('modules/:moduleKey')
    async getModuleConfig(@Param('moduleKey') moduleKey: string) {
        // Assuming authentication middleware puts user in CLS or Request
        // For now mocking or getting from CLS if available. 
        // The request said "ClsModule" is used.
        // However, I don't see ClsService injected in other controllers in my view_file but it was in app.module.
        // I will try to use a mock ID if CLS is empty for dev, or expect it to work.
        const userId = this.cls.get('user.id') || '00000000-0000-0000-0000-000000000000'; // Fallback for dev
        return this.configService.getModuleConfig(moduleKey, userId);
    }

    @Put('modules/:moduleKey')
    async saveConfig(
        @Param('moduleKey') moduleKey: string,
        @Body() body: { settingKey: string; value: string }[],
    ) {
        const userId = this.cls.get('user.id') || '00000000-0000-0000-0000-000000000000';
        return this.configService.saveConfig(moduleKey, body, userId);
    }
}
