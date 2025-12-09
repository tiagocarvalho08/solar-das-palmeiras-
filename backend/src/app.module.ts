import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TasksModule } from './modules/tasks/tasks.module';
import { CustomizationModule } from './modules/customization/customization.module';

@Module({
  imports: [TasksModule, CustomizationModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
