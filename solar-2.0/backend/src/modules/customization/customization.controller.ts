import { Body, Controller, Get, Put } from '@nestjs/common';
import { CustomizationService } from './customization.service';
import { SystemSettings, UpdateSettingsDto } from './settings.model';
import { ApiTags, ApiOperation, ApiResponse, ApiBody } from '@nestjs/swagger';

@ApiTags('Customização')
@Controller('settings')
export class CustomizationController {
    constructor(private readonly customizationService: CustomizationService) { }

    @Get()
    @ApiOperation({ summary: 'Obter configurações visuais', description: 'Retorna as configurações de tema e identidade visual atuais.' })
    @ApiResponse({ status: 200, description: 'Configurações recuperadas com sucesso.', type: SystemSettings })
    async getSettings(): Promise<SystemSettings> {
        return this.customizationService.getSettings();
    }

    @Put()
    @ApiOperation({ summary: 'Atualizar configurações', description: 'Atualiza o tema, logo e outras configurações visuais.' })
    @ApiBody({ type: UpdateSettingsDto })
    @ApiResponse({ status: 200, description: 'Configurações atualizadas.', type: SystemSettings })
    async updateSettings(@Body() updateSettingsDto: UpdateSettingsDto): Promise<SystemSettings> {
        console.log('API Received updateSettings payload:', JSON.stringify(updateSettingsDto, null, 2));
        return this.customizationService.updateSettings(updateSettingsDto);
    }
}
