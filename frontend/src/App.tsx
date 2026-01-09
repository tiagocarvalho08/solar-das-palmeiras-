import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout } from './core/layout/MainLayout';
import { HomePage } from './modules/home/HomePage';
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
import { UIProvider } from './core/contexts/UIContext';

function App() {
  return (
    <ThemeProvider>
      <UIProvider>
        <ToastProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<MainLayout />}>
                <Route index element={<HomePage />} />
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

                <Route path="/admin/users" element={<UserList />} />
                <Route path="/admin/users/new" element={<UserForm />} />
                <Route path="/admin/users/:id" element={<UserForm />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Routes>
          </BrowserRouter>
        </ToastProvider>
      </UIProvider>
    </ThemeProvider>
  );
}

export default App;
