import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CustomizationController } from './customization.controller';
import { CustomizationService } from './customization.service';
import { Settings } from './settings.entity';

import { MenuItem } from './menu-item.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Settings, MenuItem])],
  controllers: [CustomizationController],
  providers: [CustomizationService],
  exports: [CustomizationService], // Export service if used elsewhere
})
export class CustomizationModule { }
