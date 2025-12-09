import { Body, Controller, Get, Put } from '@nestjs/common';
import { CustomizationService } from './customization.service';
import { SystemSettings, UpdateSettingsDto } from './settings.model';

@Controller('settings')
export class CustomizationController {
    constructor(private readonly customizationService: CustomizationService) { }

    @Get()
    getSettings(): SystemSettings {
        return this.customizationService.getSettings();
    }

    @Put()
    updateSettings(@Body() updateSettingsDto: UpdateSettingsDto): SystemSettings {
        return this.customizationService.updateSettings(updateSettingsDto);
    }
}
