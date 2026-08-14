import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { KanbanController } from './kanban.controller';
import { SprintController } from './sprint.controller';
import { LaneController } from './lane.controller';
import { CardController } from './card.controller';
import { KanbanService } from './kanban.service';
import { Squad } from './entities/squad.entity';
import { SquadMember } from './entities/squad-member.entity';
import { Sprint } from './entities/sprint.entity';
import { Lane } from './entities/lane.entity';
import { Card } from './entities/card.entity';
import { CardComment } from './entities/card-comment.entity';
import { SquadMessage } from './entities/squad-message.entity';
import { AuditModule } from '../audit/audit.module';
import { PermissionsModule } from '../permissions/permissions.module';
import { User } from '../users/user.entity';

import { LaneAutomation } from './entities/lane-automation.entity';
import { AutomationService } from './automation.service';
import { LaneAutomationController } from './lane-automation.controller';

import { CardType } from './entities/card-type.entity';
import { CardTypeController } from './card-type.controller';
import { ConfigurationModule } from '../configuration/configuration.module';

@Module({
    imports: [
        TypeOrmModule.forFeature([Squad, SquadMember, Sprint, Lane, Card, CardComment, User, LaneAutomation, SquadMessage, CardType]),
        AuditModule,
        PermissionsModule,
        ConfigurationModule,
    ],
    controllers: [KanbanController, SprintController, LaneController, CardController, LaneAutomationController, CardTypeController],
    providers: [KanbanService, AutomationService],
    exports: [KanbanService],
})

export class KanbanModule { }

