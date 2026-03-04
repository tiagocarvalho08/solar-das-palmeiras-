import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout } from './core/layout/MainLayout';
import { HomePage } from './modules/home/HomePage';
import { RedirectHome } from './modules/home/RedirectHome';
import { ModulesPage } from './modules/home/ModulesPage';
import { ModuleDetailsPage } from './modules/home/ModuleDetailsPage';
import { ThemeProvider } from './core/theme/ThemeContext';
import { ConfigurationModule } from './modules/configuration/ui/ConfigurationModule';
import { CustomizationModule } from './modules/customization/ui/CustomizationModule';
import { ToastProvider } from './core/ui/toast/ToastProvider';
import { DbEditorModule } from './modules/dbeditor/DbEditorModule';
import { AuditList } from './modules/audit/AuditList';
import { AddressMasterPage } from './modules/address/AddressMasterPage';
import { CostCenterList } from './modules/cost-center/CostCenterList';
import { OrganizationalUnitList } from './modules/organizational-unit/OrganizationalUnitList';
import { UserList } from './modules/users/ui/UserList';
import { UserForm } from './modules/users/ui/UserForm';
import { NotificationsModule } from './modules/notifications/NotificationsModule';
import { SearchModule } from './modules/search/SearchModule';
import { HierarchyModule } from './modules/hierarchy/HierarchyModule';
import { PositionsModule } from './modules/positions/ui/PositionsModule';
import { ApisModule } from './modules/apis/ApisModule';
import { PermissionsPage } from './modules/permissions/ui/PermissionsPage';
import { PermissionGroupsPage } from './modules/permissions/ui/PermissionGroupsPage';
import { RoleBasedHomePage } from './modules/permissions/ui/RoleBasedHomePage';
import { UIProvider } from './core/contexts/UIContext';
import { EmailModule } from './modules/email/EmailModule';
import DriveModule from './modules/drive/DriveModule';
import { KanbanModule } from './modules/kanban/ui/KanbanModule';
import { PortalModule } from './modules/portal/PortalModule';
import { CampaignsModule } from './modules/campaigns/CampaignsModule';
import { PortalRenderer } from './modules/portal/ui/PortalRenderer';
import { RankingPage } from './modules/campaigns/ui/RankingPage';
import { ParticipantConfirmationPage } from './modules/campaigns/ui/ParticipantConfirmationPage';
import { UnsubscribePage } from './modules/email/UnsubscribePage';
import { AuthProvider, useAuth } from './modules/auth/context/AuthContext';
import { LoginPage } from './modules/auth/ui/LoginPage';
import { UnauthorizedPage } from './modules/auth/ui/UnauthorizedPage';
import { useInactivity } from './core/hooks/useInactivity';

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  if (loading) return <div>Carregando...</div>;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <>{children}</>;
};

// Componente wrapper para usar o hook dentro do AuthProvider
const InactivityHandler = () => {
  useInactivity();
  return null;
};

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <InactivityHandler />
        <UIProvider>
          <ToastProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/unauthorized" element={<UnauthorizedPage />} />
                <Route path="/unsubscribe" element={<UnsubscribePage />} />
                <Route path="/p/:slug" element={<PortalRenderer />} />
                <Route path="/campaign/confirm/:token" element={<ParticipantConfirmationPage />} />
                <Route path="/campaigns/view-ranking/:id" element={<ProtectedRoute><RankingPage /></ProtectedRoute>} />

                <Route path="/" element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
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
                  <Route path="campaigns/*" element={<CampaignsModule />} />

                  <Route path="/admin/users" element={<UserList />} />
                  <Route path="/admin/users/new" element={<UserForm />} />
                  <Route path="/admin/users/:id" element={<UserForm />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Route>
              </Routes>
            </BrowserRouter>
          </ToastProvider>
        </UIProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
