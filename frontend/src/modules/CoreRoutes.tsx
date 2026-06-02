
import { Route } from 'react-router-dom';
import { HomePage } from './home/HomePage';
import { RedirectHome } from './home/RedirectHome';
import { RoleBasedHomePage } from './permissions/ui/RoleBasedHomePage';
import { ModulesPage } from './home/ModulesPage';
import { ModuleDetailsPage } from './home/ModuleDetailsPage';
import { SearchModule } from './search/SearchModule';
import { NotificationsModule } from './notifications/NotificationsModule';
import { ConfigurationModule } from './configuration/ui/ConfigurationModule';
import { CustomizationModule } from './customization/ui/CustomizationModule';
import { DbEditorModule } from './dbeditor/DbEditorModule';
import { AuditList } from './audit/AuditList';
import { AddressMasterPage } from './address/AddressMasterPage';
import { CostCenterList } from './cost-center/CostCenterList';
import { OrganizationalUnitList } from './organizational-unit/OrganizationalUnitList';
import { HierarchyModule } from './hierarchy/HierarchyModule';
import { PositionsModule } from './positions/ui/PositionsModule';
import { ApisModule } from './apis/ApisModule';
import { PermissionsPage } from './permissions/ui/PermissionsPage';
import { PermissionGroupsPage } from './permissions/ui/PermissionGroupsPage';
import { EmailModule } from './email/EmailModule';
import DriveModule from './drive/DriveModule';
import { KanbanModule } from './kanban/ui/KanbanModule';
import { PortalModule } from './portal/PortalModule';
import { UserList } from './users/ui/UserList';
import { UserForm } from './users/ui/UserForm';
import { BackgroundJobsModule } from './core/background-jobs/BackgroundJobsModule';
import { BlogModule } from './blog/ui/BlogModule';
import AdminStepsPage from './dumont/pages/AdminStepsPage';
import DumontHomePage from './dumont/pages/DumontHomePage';
import DumontStatementPage from './dumont/pages/DumontStatementPage';
import DumontAccountAdminPage from './dumont/pages/DumontAccountAdminPage';
import SftpImportModule from './sftp-import/SftpImportModule';

export const coreRoutes = (
    <>
        <Route index element={<RedirectHome />} />
        <Route path="home" element={<HomePage />} />
        <Route path="modules" element={<ModulesPage />} />
        <Route path="modules/:key" element={<ModuleDetailsPage />} />
        <Route path="search/*" element={<SearchModule />} />
        <Route path="notifications/*" element={<NotificationsModule />} />
        <Route path="configuration/*" element={<ConfigurationModule />} />
        <Route path="settings/*" element={<CustomizationModule />} />
        <Route path="db-editor/*" element={<DbEditorModule />} />
        <Route path="audit" element={<AuditList />} />
        <Route path="address-master" element={<AddressMasterPage />} />
        <Route path="cost-centers" element={<CostCenterList />} />
        <Route path="organizational-units" element={<OrganizationalUnitList />} />
        <Route path="hierarchy/*" element={<HierarchyModule />} />
        <Route path="positions/*" element={<PositionsModule />} />
        <Route path="apis/*" element={<ApisModule />} />
        <Route path="permissions" element={<PermissionsPage />} />
        <Route path="permissions/groups" element={<PermissionGroupsPage />} />
        <Route path="permissions/groups/home" element={<RoleBasedHomePage />} />
        <Route path="email/*" element={<EmailModule />} />
        <Route path="drive/*" element={<DriveModule />} />
        <Route path="kanban/*" element={<KanbanModule />} />
        <Route path="portal/*" element={<PortalModule />} />
        <Route path="admin/blog/*" element={<BlogModule />} />

        <Route path="/admin/users" element={<UserList />} />
        <Route path="/admin/users/new" element={<UserForm />} />
        <Route path="/admin/users/:id" element={<UserForm />} />
        <Route path="background-jobs/*" element={<BackgroundJobsModule />} />
        <Route path="admin/dumont" element={<AdminStepsPage />} />
        <Route path="admin/dumont/:tab" element={<AdminStepsPage />} />
        <Route path="dumont" element={<DumontHomePage />} />
        <Route path="dumont/statement" element={<DumontStatementPage />} />
        <Route path="admin/dumont/accounts" element={<DumontAccountAdminPage />} />
        <Route path="sftp-import/*" element={<SftpImportModule />} />
    </>
);
