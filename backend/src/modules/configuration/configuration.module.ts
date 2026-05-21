import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SftpImportModule } from '../sftp-import/sftp-import.module';
import { ConfigurationService } from './configuration.service';
import { ConfigurationController } from './configuration.controller';
import { SettingsDefinition } from './settings-definition.entity';
import { ConfigurationValue } from './configuration-value.entity';

@Module({
    imports: [
        TypeOrmModule.forFeature([SettingsDefinition, ConfigurationValue]),
        forwardRef(() => SftpImportModule),
    ],
    controllers: [ConfigurationController],
    providers: [ConfigurationService],
    exports: [ConfigurationService],
})
export class ConfigurationModule { }
