import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CustomizationController } from './customization.controller';
import { CustomizationService } from './customization.service';
import { Settings } from './settings.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Settings])],
  controllers: [CustomizationController],
  providers: [CustomizationService],
})
export class CustomizationModule { }
