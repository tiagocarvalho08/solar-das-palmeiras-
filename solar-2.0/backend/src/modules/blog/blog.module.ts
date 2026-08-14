import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BlogPost } from './entities/blog-post.entity';
import { BlogSetting } from './entities/blog-setting.entity';
import { BlogService } from './blog.service';
import { BlogSettingsService } from './blog-settings.service';
import { BlogController } from './blog.controller';
import { BlogSettingsController } from './blog-settings.controller';
import { AuditModule } from '../audit/audit.module';
import { PermissionsModule } from '../permissions/permissions.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([BlogPost, BlogSetting]),
        AuditModule,
        PermissionsModule,
    ],
    providers: [BlogService, BlogSettingsService],
    controllers: [BlogSettingsController, BlogController],
    exports: [BlogService, BlogSettingsService],
})
export class BlogModule {}
