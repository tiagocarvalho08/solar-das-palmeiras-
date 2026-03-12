import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { BackgroundJob } from './background-job.entity';
import { BackgroundJobsService } from './background-jobs.service';
import { BackgroundJobsController } from './background-jobs.controller';

@Module({
    imports: [
        TypeOrmModule.forFeature([BackgroundJob]),
        ScheduleModule.forRoot(), // Importa aqui localmente também para garantir escopo ou inicializar globalmente se ja houver (ja foi init no app.module mas nao custa)
    ],
    providers: [BackgroundJobsService],
    controllers: [BackgroundJobsController],
    exports: [BackgroundJobsService], // Exportamos para que os outros módulos possam usar o enqueue
})
export class BackgroundJobsModule { }
