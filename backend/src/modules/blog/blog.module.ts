import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BlogPost } from './entities/blog-post.entity';
import { BlogService } from './blog.service';
import { BlogController } from './blog.controller';
import { AuditModule } from '../audit/audit.module';
import { PermissionsModule } from '../permissions/permissions.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([BlogPost]),
        AuditModule,
        PermissionsModule,
    ],
    providers: [BlogService],
    controllers: [BlogController],
    exports: [BlogService],
})
export class BlogModule {}
