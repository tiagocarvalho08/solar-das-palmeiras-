import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EmailController } from './email.controller';
import { EmailService } from './email.service';
import { EmailTemplate } from './email-template.entity';
import { EmailHeader } from './email-header.entity';
import { EmailFooter } from './email-footer.entity';
import { EmailLog } from './email-log.entity';
import { EmailBlocklist } from './email-blocklist.entity';
import { ConfigurationModule } from '../configuration/configuration.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      EmailTemplate,
      EmailHeader,
      EmailFooter,
      EmailLog,
      EmailBlocklist,
    ]),
    ConfigurationModule,
  ],
  controllers: [EmailController],
  providers: [EmailService],
  exports: [EmailService],
})
export class EmailModule { }
