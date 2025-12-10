
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { TasksModule } from './modules/tasks/tasks.module';
import { CustomizationModule } from './modules/customization/customization.module';
import { Settings } from './modules/customization/settings.entity';
import { MenuItem } from './modules/customization/menu-item.entity';
import { DbEditorModule } from './modules/dbeditor/dbeditor.module';
import { AuditModule } from './modules/audit/audit.module';
import { AuditEntry } from './modules/audit/audit-entry.entity';
import { AuditEntryField } from './modules/audit/audit-entry-field.entity';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST || 'localhost',
      port: 5432,
      username: process.env.DB_USER || 'admin',
      password: process.env.DB_PASSWORD || 'password',
      database: process.env.DB_NAME || 'platform_db',
      entities: [Settings, MenuItem, AuditEntry, AuditEntryField],
      synchronize: true, // Auto-create tables (dev only)
    }),
    TasksModule,
    CustomizationModule,
    DbEditorModule,
    AuditModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule { }

