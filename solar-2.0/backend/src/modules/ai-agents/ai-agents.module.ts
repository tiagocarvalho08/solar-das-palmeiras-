import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Process } from "./entities/process.entity";
import { Step } from "./entities/step.entity";
import { ProcessExecution } from "./entities/process-execution.entity";
import { StepExecution } from "./entities/step-execution.entity";
import { EventLog } from "./entities/event-log.entity";
import { ApprovalQueue } from "./entities/approval-queue.entity";
import { QueueChat } from "./entities/queue-chat.entity";
import { McpCapability } from "./entities/mcp-capability.entity";
import { AiAgentsConfigService } from "./ai-agents-config.service";
import { GoogleDriveService } from "./google-drive.service";
import { McpGatewayService } from "./mcp-gateway.service";
import { AiAgentsService } from "./ai-agents.service";
import { AiAgentsController } from "./ai-agents.controller";
import { ConfigurationModule } from "../configuration/configuration.module";
import { AuditModule } from "../audit/audit.module";
import { EmailModule } from "../email/email.module";

@Module({
    imports: [
        TypeOrmModule.forFeature([
            Process,
            Step,
            ProcessExecution,
            StepExecution,
            EventLog,
            ApprovalQueue,
            QueueChat,
            McpCapability
        ]),
        ConfigurationModule,
        AuditModule,
        EmailModule
    ],
    providers: [
        AiAgentsConfigService,
        GoogleDriveService,
        McpGatewayService,
        AiAgentsService
    ],
    controllers: [AiAgentsController],
    exports: [AiAgentsService, McpGatewayService]
})
export class AiAgentsModule {}

