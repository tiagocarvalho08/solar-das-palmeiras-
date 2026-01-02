import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigurationService } from './configuration.service';
import { ConfigurationController } from './configuration.controller';
import { SettingsDefinition } from './settings-definition.entity';
import { ConfigurationValue } from './configuration-value.entity';

@Module({
    imports: [
        TypeOrmModule.forFeature([SettingsDefinition, ConfigurationValue]),
    ],
    controllers: [ConfigurationController],
    providers: [ConfigurationService],
    exports: [ConfigurationService],
})
export class ConfigurationModule { }
