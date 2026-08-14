import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { PositionsService } from './positions.service';
import { PositionsController } from './positions.controller';
import { Position } from './entities/position.entity';
import { PositionItem } from './entities/position-item.entity';
import { ConfigurationModule } from '../configuration/configuration.module';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Position, PositionItem]),
    ConfigurationModule,
    AuditModule
  ],
  controllers: [PositionsController],
  providers: [PositionsService],
  exports: [PositionsService], // Export service if needed by Users module
})
export class PositionsModule { }
