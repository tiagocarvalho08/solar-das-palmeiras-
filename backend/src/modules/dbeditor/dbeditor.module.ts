import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DbEditorController } from './dbeditor.controller';
import { DbEditorService } from './dbeditor.service';

@Module({
    imports: [TypeOrmModule.forFeature([])],
    controllers: [DbEditorController],
    providers: [DbEditorService],
    exports: [DbEditorService],
})
export class DbEditorModule { }
