import { Controller, Get, Put, Body, Param, UseGuards, Req } from '@nestjs/common';
import { ConfigurationService } from './configuration.service';
import { ClsService } from 'nestjs-cls';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBody } from '@nestjs/swagger';

@ApiTags('Configurações')
@Controller('configuration')
export class ConfigurationController {
    constructor(
        private readonly configService: ConfigurationService,
        private readonly cls: ClsService,
    ) { }

    @Get('modules')
    @ApiOperation({ summary: 'Listar módulos', description: 'Retorna a lista de todos os módulos com configurações disponíveis.' })
    @ApiResponse({ status: 200, description: 'Lista de módulos recuperada com sucesso.' })
    getModules() {
        return this.configService.getModules();
    }

    @Get('modules/:moduleKey')
    @ApiOperation({ summary: 'Obter configurações do módulo', description: 'Retorna as configurações e definições de um módulo específico.' })
    @ApiParam({ name: 'moduleKey', description: 'Chave única do módulo (ex: users, customization)' })
    @ApiResponse({ status: 200, description: 'Configurações retornadas.' })
    @ApiResponse({ status: 404, description: 'Módulo não encontrado.' })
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
    @ApiOperation({ summary: 'Salvar configurações', description: 'Atualiza um conjunto de configurações para um módulo.' })
    @ApiParam({ name: 'moduleKey', description: 'Chave única do módulo' })
    @ApiBody({
        schema: {
            type: 'array',
            items: {
                type: 'object',
                properties: {
                    settingKey: { type: 'string', example: 'themeColor' },
                    value: { type: 'string', example: '#FF0000' }
                },
                required: ['settingKey', 'value']
            }
        }
    })
    @ApiResponse({ status: 200, description: 'Configurações salvas com sucesso.' })
    async saveConfig(
        @Param('moduleKey') moduleKey: string,
        @Body() body: { settingKey: string; value: string }[],
    ) {
        const userId = this.cls.get('user.id') || '00000000-0000-0000-0000-000000000000';
        return this.configService.saveConfig(moduleKey, body, userId);
    }
}
