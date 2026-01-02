import { Body, Controller, Get, Put } from '@nestjs/common';
import { CustomizationService } from './customization.service';
import { SystemSettings, UpdateSettingsDto } from './settings.model';

@Controller('settings')
export class CustomizationController {
    constructor(private readonly customizationService: CustomizationService) { }

    @Get()
    async getSettings(): Promise<SystemSettings> {
        return this.customizationService.getSettings();
    }

    @Put()
    async updateSettings(@Body() updateSettingsDto: UpdateSettingsDto): Promise<SystemSettings> {
        console.log('API Received updateSettings payload:', JSON.stringify(updateSettingsDto, null, 2));
        return this.customizationService.updateSettings(updateSettingsDto);
    }
}
