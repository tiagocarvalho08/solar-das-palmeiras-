import { Module } from '@nestjs/common';
import { EmailService } from './email.service';
import { EmailController } from './email.controller';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EmailTemplate } from './email-template.entity';
import { EmailHeader } from './email-header.entity';
import { EmailFooter } from './email-footer.entity';
import { EmailLog } from './email-log.entity';
import { EmailBlocklist } from './email-blocklist.entity';
import { ConfigurationModule } from '../configuration/configuration.module';
import { AuditModule } from '../audit/audit.module';
import { BackgroundJobsModule } from '../background-jobs/background-jobs.module';

@Module({
  imports: [
    ConfigurationModule,
    AuditModule,
    BackgroundJobsModule,
    TypeOrmModule.forFeature([
      EmailTemplate,
      EmailHeader,
      EmailFooter,
      EmailLog,
      EmailBlocklist
    ])
  ],
  controllers: [EmailController],
  providers: [EmailService],
  exports: [EmailService]
})
export class EmailModule { }
