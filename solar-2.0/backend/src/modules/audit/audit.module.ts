
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditEntry } from './audit-entry.entity';
import { AuditEntryField } from './audit-entry-field.entity';
import { AuditService } from './audit.service';
import { AuditController } from './audit.controller';
import { AuditSubscriber } from './audit.subscriber';

@Module({
    imports: [TypeOrmModule.forFeature([AuditEntry, AuditEntryField])],
    providers: [AuditService, AuditSubscriber],
    controllers: [AuditController],
    exports: [AuditService, AuditSubscriber],
})
export class AuditModule { }
