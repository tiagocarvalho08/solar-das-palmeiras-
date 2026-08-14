import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { MainLayout } from './core/layout/MainLayout';
import { ThemeProvider } from './core/theme/ThemeContext';
import { ToastProvider } from './core/ui/toast/ToastProvider';
import { UIProvider } from './core/contexts/UIContext';
import { PortalRenderer } from './modules/portal/ui/PortalRenderer';
import { BlogPublicPage } from './modules/blog/ui/BlogPublicPage';

import { UnsubscribePage } from './modules/email/UnsubscribePage';
import { AuthProvider, useAuth } from './modules/auth/context/AuthContext';
import { LoginPage } from './modules/auth/ui/LoginPage';
import { UnauthorizedPage } from './modules/auth/ui/UnauthorizedPage';
import { useInactivity } from './core/hooks/useInactivity';
import { coreRoutes } from './modules/CoreRoutes';
import { clientRoutes } from './modules/ClientRoutes';
import DumontPage from './modules/dumont/pages/DumontPage';
import { SalesPilotModule } from './modules/salespilot/SalesPilotModule';
import { AiAgentsModule } from './modules/ai-agents/AiAgentsModule';
import modulesConfig from './modules.config.json';
import { InterviewChat } from './modules/ai-assessment/components/InterviewChat';
import { InterviewSummary } from './modules/ai-assessment/components/InterviewSummary';
import { AiAssessmentDashboard } from './modules/ai-assessment/components/AiAssessmentDashboard';
import { AiAssessmentAdmin } from './modules/ai-assessment/components/admin/AiAssessmentAdmin';
import LearningPage from './modules/learning/pages/LearningPage';
import FlvModule from './modules/flv/FlvModule';
import FlvSupplierPortalPage from './modules/flv/pages/FlvSupplierPortalPage';
import CondominioModule from './modules/condominio/CondominioModule';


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
  const isLandingPageDomain = !window.location.hostname.startsWith('admin.') && 
                             !window.location.hostname.startsWith('sandbox.') &&
                             !window.location.hostname.includes('localhost');

  return (
    <ThemeProvider>
      <AuthProvider>
        <InactivityHandler />
        <UIProvider>
          <ToastProvider>
            <BrowserRouter>
              <Routes>
                {/* Rota Standalone do Condomínio / Solar das Palmeiras */}
                <Route path="/condominio/*" element={<CondominioModule />} />

                {/* 1. Rotas Exclusivas para o domínio de Landing Page */}
                {isLandingPageDomain && (
                  <>
                    <Route path="/" element={<PortalRenderer slug="home" />} />
                    <Route path="/blog" element={<BlogPublicPage />} />
                    <Route path="/blog/:slug" element={<BlogPublicPage />} />
                    <Route path="/:slug" element={<PortalRenderer />} />
                    {/* Catch-all para Landing Page (evita mostrar dashboard) */}
                    <Route path="*" element={<Navigate to="/" replace />} />
                  </>
                )}

                {/* 2. Rotas Padrão (Admin/Portal comum) */}
                <Route path="/login" element={<LoginPage />} />
                <Route path="/unauthorized" element={<UnauthorizedPage />} />
                <Route path="/unsubscribe" element={<UnsubscribePage />} />
                <Route path="/p/:slug" element={<PortalRenderer />} />
                <Route path="/blog" element={<BlogPublicPage />} />
                <Route path="/blog/:slug" element={<BlogPublicPage />} />
                <Route path="/assessment/interview" element={<InterviewChat />} />
                <Route path="/assessment/summary/:id" element={<InterviewSummary />} />
                <Route path="/learning" element={<LearningPage />} />
                <Route path="/flv/fornecedor/:token" element={<FlvSupplierPortalPage />} />


                {/* 3. Dashboard Protegido (Só aparece se NÃO for domínio de Landing Page) */}
                {!isLandingPageDomain && (
                    <>
                      <Route path="/" element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
                        {coreRoutes}
                        {clientRoutes}
                      </Route>
                      <Route path="/assessment/dashboard" element={<ProtectedRoute><AiAssessmentDashboard /></ProtectedRoute>} />
                      <Route path="/assessment/admin" element={<ProtectedRoute><AiAssessmentAdmin /></ProtectedRoute>} />
                      {/* Rota Full-Screen (Sem Layout Padrão) */}
                      {modulesConfig.modules.DumontModule && (
                        <Route path="/dumont/chat" element={<ProtectedRoute><DumontPage /></ProtectedRoute>} />
                      )}
                      {modulesConfig.modules.SalesPilotModule && (
                        <Route path="/admin/salespilot/*" element={<ProtectedRoute><SalesPilotModule /></ProtectedRoute>} />
                      )}
                      {modulesConfig.modules.AiAgentsModule && (
                        <Route path="/ai-agents/*" element={<ProtectedRoute><AiAgentsModule /></ProtectedRoute>} />
                      )}
                      {modulesConfig.modules.FlvModule && (
                        <Route path="/flv/*" element={<ProtectedRoute><FlvModule /></ProtectedRoute>} />
                      )}
                      <Route path="*" element={<Navigate to="/" replace />} />
                    </>
                )}

                {/* 4. Fallback Global */}
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
          </ToastProvider>
        </UIProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
