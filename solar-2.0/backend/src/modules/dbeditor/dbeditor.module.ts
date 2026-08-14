import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DbEditorController } from './dbeditor.controller';
import { DbEditorService } from './dbeditor.service';

import { AuditModule } from '../audit/audit.module';

@Module({
    imports: [TypeOrmModule.forFeature([]), AuditModule],
    controllers: [DbEditorController],
    providers: [DbEditorService],
    exports: [DbEditorService],
})
export class DbEditorModule { }
