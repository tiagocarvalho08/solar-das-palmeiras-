import { Module } from '@nestjs/common';
import { LearningController } from './learning.controller';

@Module({
  controllers: [LearningController],
  providers: [],
  exports: [],
})
export class LearningModule {}
