import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { Notification } from './notification.entity';
import { ConfigurationModule } from '../configuration/configuration.module';
import { UsersModule } from '../users/users.module';
import { OrganizationalUnitModule } from '../organizational-unit/organizational-unit.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Notification]),
    ConfigurationModule,
    forwardRef(() => UsersModule),
    OrganizationalUnitModule,
  ],
  controllers: [NotificationsController],
  providers: [NotificationsService],
  exports: [NotificationsService],
})
export class NotificationsModule { }
