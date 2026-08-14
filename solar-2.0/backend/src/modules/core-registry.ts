import * as fs from 'fs';
import * as path from 'path';

import { CustomizationModule } from './customization/customization.module';
import { Settings } from './customization/settings.entity';
import { MenuItem } from './customization/menu-item.entity';
import { DbEditorModule } from './dbeditor/dbeditor.module';
import { AuditModule } from './audit/audit.module';
import { AuditEntry } from './audit/audit-entry.entity';
import { AuditEntryField } from './audit/audit-entry-field.entity';
import { AddressModule } from './address/address.module';
import { AddressMaster } from './address/address-master.entity';
import { Address } from './address/address.entity';
import { CostCenterModule } from './cost-center/cost-center.module';
import { CostCenter } from './cost-center/cost-center.entity';
import { OrganizationalUnitModule } from './organizational-unit/organizational-unit.module';
import { OrganizationalUnit } from './organizational-unit/organizational-unit.entity';
import { OrganizationalUnitManagerHistory } from './organizational-unit/organizational-unit-manager-history.entity';
import { UsersModule } from './users/users.module';
import { User } from './users/user.entity';
import { UserSocialLink } from './users/user-social-link.entity';
import { UserDependent } from './users/user-dependent.entity';
import { ConfigurationModule } from './configuration/configuration.module';
import { SettingsDefinition } from './configuration/settings-definition.entity';
import { ConfigurationValue } from './configuration/configuration-value.entity';
import { NotificationsModule } from './notifications/notifications.module';
import { Notification } from './notifications/notification.entity';
import { ModulesModule } from './modules/modules.module';
import { Module as ModuleEntity } from './modules/entities/module.entity';
import { SearchModule } from './search/search.module';
import { PositionsModule } from './positions/positions.module';
import { PermissionsModule } from './permissions/permissions.module';
import { Permission } from './permissions/entities/permission.entity';
import { UserPermission } from './permissions/entities/user-permission.entity';
import { PermissionRequest } from './permissions/entities/permission-request.entity';
import { PermissionSetting } from './permissions/entities/permission-setting.entity';
import { PermissionGroupHome } from './permissions/entities/permission-group-home.entity';
import { AuthModule } from './auth/auth.module';
import { EmailModule } from './email/email.module';
import { DriveModule } from './drive/drive.module';
import { DriveFile } from './drive/entities/drive-file.entity';
import { DriveFileVersion } from './drive/entities/drive-file-version.entity';
import { ModuleApiPermission } from './modules/entities/module-api-permission.entity';
import { KanbanModule } from './kanban/kanban.module';
import { Squad } from './kanban/entities/squad.entity';
import { SquadMember } from './kanban/entities/squad-member.entity';
import { PortalModule } from './portal/portal.module';
import { BackgroundJobsModule } from './background-jobs/background-jobs.module';
import { BackgroundJob } from './background-jobs/background-job.entity';
import { BlogModule } from './blog/blog.module';
import { BlogPost } from './blog/entities/blog-post.entity';
import { BlogSetting } from './blog/entities/blog-setting.entity';
import { DumontModule } from './dumont/dumont.module';
import { DumontWorkflow } from './dumont/entities/dumont-workflow.entity';
import { DumontStep } from './dumont/entities/dumont-step.entity';
import { DumontStepExecution } from './dumont/entities/dumont-step-execution.entity';
import { DumontChatMessage } from './dumont/entities/dumont-chat-message.entity';
import { SalesPilotModule } from './salespilot/salespilot.module';
import { Lead } from './salespilot/entities/lead.entity';
import { Interaction } from './salespilot/entities/interaction.entity';
import { Campaign } from './salespilot/entities/campaign.entity';
import { CampaignStep } from './salespilot/entities/campaign-step.entity';
import { Task as SalesPilotTask } from './salespilot/entities/task.entity';
import { LeadCampaign } from './salespilot/entities/lead-campaign.entity';
import { LearningModule } from './learning/learning.module';
import { AiAssessmentModule } from './ai-assessment/ai-assessment.module';
import { AiAssessmentParticipant } from './ai-assessment/entities/ai-assessment-participant.entity';
import { AiAssessmentMessage } from './ai-assessment/entities/ai-assessment-message.entity';
import { AiAssessmentInterview } from './ai-assessment/entities/ai-assessment-interview.entity';
import { AiAssessmentProcess } from './ai-assessment/entities/ai-assessment-process.entity';
import { AiAssessmentPain } from './ai-assessment/entities/ai-assessment-pain.entity';
import { AiAssessmentAreaFriction } from './ai-assessment/entities/ai-assessment-friction.entity';
import { AiAssessmentSystem } from './ai-assessment/entities/ai-assessment-system.entity';
import { AiAssessmentActivity } from './ai-assessment/entities/ai-assessment-activity.entity';
import { AiAssessmentAiOpportunity } from './ai-assessment/entities/ai-assessment-opportunity.entity';
import { AiAssessmentMaturity } from './ai-assessment/entities/ai-assessment-maturity.entity';
import { AiAssessmentInsight } from './ai-assessment/entities/ai-assessment-insight.entity';
import { SftpImportModule } from './sftp-import/sftp-import.module';
import { SftpImportFile } from './sftp-import/sftp-import-file.entity';
import { MenuModule } from './menu/menu.module';
import { MenuGroupItem } from './menu/entities/menu-group-item.entity';

import { AiAgentsModule } from './ai-agents/ai-agents.module';
import { Process } from './ai-agents/entities/process.entity';
import { Step } from './ai-agents/entities/step.entity';
import { ProcessExecution } from './ai-agents/entities/process-execution.entity';
import { StepExecution } from './ai-agents/entities/step-execution.entity';
import { EventLog } from './ai-agents/entities/event-log.entity';
import { ApprovalQueue } from './ai-agents/entities/approval-queue.entity';
import { QueueChat } from './ai-agents/entities/queue-chat.entity';

import { FlvModule } from './flv/flv.module';
import { Store } from './flv/entities/store.entity';
import { NutepModule } from './nutep/nutep.module';
import { ProductCategory } from './flv/entities/product-category.entity';
import { Product } from './flv/entities/product.entity';
import { Supplier } from './flv/entities/supplier.entity';
import { ProductSupplier } from './flv/entities/product-supplier.entity';
import { Cycle } from './flv/entities/cycle.entity';
import { CycleItem } from './flv/entities/cycle-item.entity';
import { StoreOrder } from './flv/entities/store-order.entity';
import { StoreOrderItem } from './flv/entities/store-order-item.entity';
import { PurchaseOrder } from './flv/entities/purchase-order.entity';
import { PurchaseOrderItem } from './flv/entities/purchase-order-item.entity';
import { StockHistory } from './flv/entities/stock-history.entity';

import { CondominioModule } from './condominio/condominio.module';
import { CondominioPropriedade } from './condominio/entities/condominio-propriedade.entity';
import { CondominioReserva } from './condominio/entities/condominio-reserva.entity';
import { CondominioDespesa } from './condominio/entities/condominio-despesa.entity';


// Lógica de Orquestração Dinâmica
let modulesConfig: any = { modules: {} };
try {
    const configPath = path.join(process.cwd(), '..', 'frontend', 'src', 'modules.config.json');
    if (fs.existsSync(configPath)) {
        modulesConfig = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    }
} catch (e) {
    console.warn('Erro ao ler modules.config.json no frontend/src, carregando todos os módulos.', e);
}

const isEnabled = (moduleName: string) => {
    return modulesConfig.modules[moduleName] !== false;
};

const ALL_CORE_MODULES: { name: string, module: any, entities: any[] }[] = [
    { name: 'CustomizationModule', module: CustomizationModule, entities: [Settings, MenuItem] },
    { name: 'DbEditorModule', module: DbEditorModule, entities: [] },
    { name: 'AuditModule', module: AuditModule, entities: [AuditEntry, AuditEntryField] },
    { name: 'AddressModule', module: AddressModule, entities: [AddressMaster, Address] },
    { name: 'CostCenterModule', module: CostCenterModule, entities: [CostCenter] },
    { name: 'OrganizationalUnitModule', module: OrganizationalUnitModule, entities: [OrganizationalUnit, OrganizationalUnitManagerHistory] },
    { name: 'UsersModule', module: UsersModule, entities: [User, UserSocialLink, UserDependent] },
    { name: 'ConfigurationModule', module: ConfigurationModule, entities: [SettingsDefinition, ConfigurationValue] },
    { name: 'NotificationsModule', module: NotificationsModule, entities: [Notification] },
    { name: 'ModulesModule', module: ModulesModule, entities: [ModuleEntity, ModuleApiPermission] },
    { name: 'SearchModule', module: SearchModule, entities: [] },
    { name: 'PositionsModule', module: PositionsModule, entities: [] },
    { name: 'PermissionsModule', module: PermissionsModule, entities: [Permission, UserPermission, PermissionRequest, PermissionSetting, PermissionGroupHome] },
    { name: 'AuthModule', module: AuthModule, entities: [] },
    { name: 'EmailModule', module: EmailModule, entities: [] },
    { name: 'DriveModule', module: DriveModule, entities: [DriveFile, DriveFileVersion] },
    { name: 'KanbanModule', module: KanbanModule, entities: [Squad, SquadMember] },
    { name: 'PortalModule', module: PortalModule, entities: [] },
    { name: 'BackgroundJobsModule', module: BackgroundJobsModule, entities: [BackgroundJob] },
    { name: 'BlogModule', module: BlogModule, entities: [BlogPost, BlogSetting] },
    { name: 'DumontModule', module: DumontModule, entities: [DumontWorkflow, DumontStep, DumontStepExecution, DumontChatMessage] },
    { name: 'SalesPilotModule', module: SalesPilotModule, entities: [Lead, Interaction, Campaign, CampaignStep, SalesPilotTask, LeadCampaign] },
    { name: 'LearningModule', module: LearningModule, entities: [] },
    { 
        name: 'AiAssessmentModule', 
        module: AiAssessmentModule, 
        entities: [
            AiAssessmentParticipant, 
            AiAssessmentMessage, 
            AiAssessmentInterview, 
            AiAssessmentProcess, 
            AiAssessmentPain, 
            AiAssessmentAreaFriction, 
            AiAssessmentSystem, 
            AiAssessmentActivity, 
            AiAssessmentAiOpportunity, 
            AiAssessmentMaturity, 
            AiAssessmentInsight
        ] 
    },
    { name: 'SftpImportModule', module: SftpImportModule, entities: [SftpImportFile] },
    { name: 'MenuModule', module: MenuModule, entities: [MenuGroupItem] },
    { name: 'AiAgentsModule', module: AiAgentsModule, entities: [Process, Step, ProcessExecution, StepExecution, EventLog, ApprovalQueue, QueueChat] },
    {
        name: 'FlvModule',
        module: FlvModule,
        entities: [
            Store,
            ProductCategory,
            Product,
            Supplier,
            ProductSupplier,
            Cycle,
            CycleItem,
            StoreOrder,
            StoreOrderItem,
            PurchaseOrder,
            PurchaseOrderItem,
            StockHistory
        ]
    },
    {
        name: 'NutepModule',
        module: NutepModule,
        entities: []
    },
    {
        name: 'CondominioModule',
        module: CondominioModule,
        entities: [
            CondominioPropriedade,
            CondominioReserva,
            CondominioDespesa
        ]
    },
];


export const CORE_MODULES = ALL_CORE_MODULES
    .filter(m => isEnabled(m.name))
    .map(m => m.module) as any[];

export const CORE_ENTITIES = ALL_CORE_MODULES
    .filter(m => isEnabled(m.name))
    .flatMap(m => m.entities) as any[];
