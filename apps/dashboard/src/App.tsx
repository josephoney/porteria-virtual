import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { lazy, useEffect } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { SocketProvider } from './contexts/SocketContext';
import { RequireAuth, RequireRole, RequirePlatformAdmin } from './components/RequireAuth';
import { LoginPage } from './pages/LoginPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { ChangePasswordPage } from './pages/ChangePasswordPage';
import { CommunityEntryPage } from './pages/CommunityEntryPage';
import { InvitePage } from './pages/InvitePage';
import { DashboardLayout } from './components/layout/DashboardLayout';
import { ErrorBoundary } from './components/errors/ErrorBoundary';
import { Button } from './components/ui/button';
import './App.css';

// Las pantallas pesadas (paneles, tablas, gráficas y MapLibre) se cargan al
// entrar a su ruta: el login y la primera pintura no descargan todo el panel.
const PlatformPage = lazy(() =>
  import('./pages/PlatformPage').then((module) => ({ default: module.PlatformPage })),
);
const SectionsPage = lazy(() =>
  import('./pages/SectionsPage').then((module) => ({ default: module.SectionsPage })),
);
const UnitsPage = lazy(() =>
  import('./pages/UnitsPage').then((module) => ({ default: module.UnitsPage })),
);
const AnalysisPage = lazy(() =>
  import('./pages/AnalysisPage').then((module) => ({ default: module.AnalysisPage })),
);
const AdminPanel = lazy(() =>
  import('./components/admin/AdminPanel').then((module) => ({ default: module.AdminPanel })),
);
const AccessPointsPanel = lazy(() =>
  import('./components/admin/AccessPointsPanel').then((module) => ({
    default: module.AccessPointsPanel,
  })),
);
const MyOrganizationPage = lazy(() =>
  import('./pages/MyOrganizationPage').then((module) => ({
    default: module.MyOrganizationPage,
  })),
);
const GuardPanel = lazy(() =>
  import('./components/guard/GuardPanel').then((module) => ({ default: module.GuardPanel })),
);
const OperatorPanel = lazy(() =>
  import('./components/operator/OperatorPanel').then((module) => ({
    default: module.OperatorPanel,
  })),
);
const ResidentHomePage = lazy(() =>
  import('./pages/ResidentHomePage').then((module) => ({ default: module.ResidentHomePage })),
);
const ResidentAuthorizationsPage = lazy(() =>
  import('./pages/ResidentAuthorizationsPage').then((module) => ({
    default: module.ResidentAuthorizationsPage,
  })),
);
const ResidentAuthorizationNewPage = lazy(() =>
  import('./pages/ResidentAuthorizationNewPage').then((module) => ({
    default: module.ResidentAuthorizationNewPage,
  })),
);
const ResidentAuthorizationBulkPage = lazy(() =>
  import('./pages/ResidentAuthorizationBulkPage').then((module) => ({
    default: module.ResidentAuthorizationBulkPage,
  })),
);

function HomePage() {
  const { user, activeMembership } = useAuth();

  if (user?.isPlatformAdmin && activeMembership?.id === 'platform') {
    return <Navigate to="/platform" replace />;
  }

  if (activeMembership && ['owner', 'tenant', 'resident'].includes(activeMembership.role)) {
    return <Navigate to="/resident" replace />;
  }

  if (activeMembership && ['org_admin', 'community_admin'].includes(activeMembership.role)) {
    return <Navigate to="/admin" replace />;
  }

  if (activeMembership?.role === 'guard') {
    return <Navigate to="/guard" replace />;
  }

  return <OperatorPanel />;
}

function AppRequiredPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  function goToLogin() {
    logout();
    navigate('/login', { replace: true });
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-6">
      <div className="w-full max-w-md space-y-5 text-center">
        <div className="space-y-2">
          <h1 className="font-heading text-2xl font-bold tracking-tight">Usa Zima QR Access</h1>
          <p className="text-sm text-muted-foreground">
            La app de residentes y guardias está disponible para Android e iOS. Desde el dashboard
            solo se administra la comunidad.
          </p>
        </div>
        {user && (
          <p className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
            Sesión activa: <span className="font-medium text-foreground">{user.email}</span>
          </p>
        )}
        <Button type="button" className="w-full" onClick={goToLogin}>
          Cerrar sesión y usar otra cuenta
        </Button>
      </div>
    </div>
  );
}

function DashboardApp() {
  const { pathname } = useLocation();
  const { activeMembership } = useAuth();

  return (
    <ErrorBoundary resetKey={pathname} fullPage>
      <PasswordChangeRedirect />
      {/* Remonta la pantalla activa al cambiar de contexto: además de limpiar el
          cache, garantiza que los paneles vuelvan a pedir sus datos con el
          token de la organización nueva. */}
      <Routes key={activeMembership?.id ?? 'anonymous'}>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route
          path="/change-password"
          element={
            <RequireAuth>
              <ChangePasswordPage />
            </RequireAuth>
          }
        />
        <Route path="/c/:slug" element={<CommunityEntryPage />} />
        <Route path="/invite/:token" element={<InvitePage />} />
        <Route
          path="/app-required"
          element={
            <RequireAuth>
              <AppRequiredPage />
            </RequireAuth>
          }
        />
        <Route
          path="/"
          element={
            <RequireAuth>
              <SocketProvider>
                <DashboardLayout />
              </SocketProvider>
            </RequireAuth>
          }
        >
          <Route index element={<HomePage />} />
          <Route
            path="platform"
            element={
              <RequirePlatformAdmin>
                <PlatformPage />
              </RequirePlatformAdmin>
            }
          />
          <Route
            path="platform/organizations"
            element={
              <RequirePlatformAdmin>
                <PlatformPage />
              </RequirePlatformAdmin>
            }
          />
          <Route
            path="platform/communities"
            element={
              <RequirePlatformAdmin>
                <PlatformPage />
              </RequirePlatformAdmin>
            }
          />
          <Route
            path="platform/sections"
            element={
              <RequirePlatformAdmin>
                <SectionsPage />
              </RequirePlatformAdmin>
            }
          />
          <Route
            path="platform/units"
            element={
              <RequirePlatformAdmin>
                <UnitsPage />
              </RequirePlatformAdmin>
            }
          />
          <Route
            path="platform/invitations"
            element={
              <RequirePlatformAdmin>
                <PlatformPage />
              </RequirePlatformAdmin>
            }
          />
          <Route
            path="platform/users"
            element={
              <RequirePlatformAdmin>
                <PlatformPage />
              </RequirePlatformAdmin>
            }
          />
          <Route
            path="platform/bitacora"
            element={
              <RequirePlatformAdmin>
                <AnalysisPage scope="platform" />
              </RequirePlatformAdmin>
            }
          />
          <Route
            path="platform/reports"
            element={
              <RequirePlatformAdmin>
                <AnalysisPage scope="platform" />
              </RequirePlatformAdmin>
            }
          />
          <Route
            path="platform/history"
            element={
              <RequirePlatformAdmin>
                <AnalysisPage scope="platform" />
              </RequirePlatformAdmin>
            }
          />
          <Route path="analysis" element={<Navigate to="/analysis/bitacora-accesos" replace />} />
          <Route
            path="analysis/bitacora-accesos"
            element={
              <RequireRole role={['org_admin', 'community_admin', 'operator', 'guard']}>
                <AnalysisPage />
              </RequireRole>
            }
          />
          <Route
            path="analysis/turnos"
            element={
              <RequireRole role={['org_admin', 'community_admin']}>
                <AnalysisPage />
              </RequireRole>
            }
          />
          <Route
            path="analysis/:section"
            element={
              <RequireRole role={['org_admin', 'community_admin', 'operator', 'guard']}>
                <AnalysisPage />
              </RequireRole>
            }
          />
          <Route
            path="admin"
            element={
              <RequireRole role={['org_admin', 'community_admin']}>
                <AdminPanel />
              </RequireRole>
            }
          />
          <Route
            path="admin/organization"
            element={
              <RequireRole role={['org_admin']}>
                <MyOrganizationPage />
              </RequireRole>
            }
          />
          <Route
            path="admin/communities"
            element={
              <RequireRole role={['org_admin', 'community_admin']}>
                <AdminPanel />
              </RequireRole>
            }
          />
          <Route
            path="admin/sections"
            element={
              <RequireRole role={['org_admin', 'community_admin']}>
                <SectionsPage />
              </RequireRole>
            }
          />
          <Route
            path="admin/units"
            element={
              <RequireRole role={['org_admin', 'community_admin']}>
                <UnitsPage />
              </RequireRole>
            }
          />
          <Route
            path="admin/invitations"
            element={
              <RequireRole role={['org_admin', 'community_admin']}>
                <AdminPanel />
              </RequireRole>
            }
          />
          <Route
            path="admin/users"
            element={
              <RequireRole role={['org_admin', 'community_admin']}>
                <AdminPanel />
              </RequireRole>
            }
          />
          <Route
            path="admin/calls"
            element={
              <RequireRole role={['org_admin', 'community_admin']}>
                <AdminPanel />
              </RequireRole>
            }
          />
          <Route
            path="admin/access-points"
            element={
              <RequireRole role={['org_admin', 'community_admin']}>
                <AccessPointsPanel />
              </RequireRole>
            }
          />
          <Route
            path="resident"
            element={
              <RequireRole role={['owner', 'tenant', 'resident']}>
                <ResidentHomePage />
              </RequireRole>
            }
          />
          <Route
            path="resident/authorizations"
            element={
              <RequireRole role={['owner', 'tenant', 'resident']}>
                <ResidentAuthorizationsPage />
              </RequireRole>
            }
          />
          <Route
            path="resident/authorizations/new"
            element={
              <RequireRole role={['owner', 'tenant', 'resident']}>
                <ResidentAuthorizationNewPage />
              </RequireRole>
            }
          />
          <Route
            path="resident/authorizations/bulk"
            element={
              <RequireRole role={['owner', 'tenant', 'resident']}>
                <ResidentAuthorizationBulkPage />
              </RequireRole>
            }
          />
          <Route
            path="guard"
            element={
              <RequireRole role={['org_admin', 'community_admin', 'guard']}>
                <GuardPanel />
              </RequireRole>
            }
          />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </ErrorBoundary>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <DashboardApp />
      </AuthProvider>
    </BrowserRouter>
  );
}

/**
 * Lleva a la pantalla de cambio cuando la API responde que la contraseña
 * temporal sigue pendiente, sin importar en qué pantalla estaba la persona.
 */
function PasswordChangeRedirect() {
  const navigate = useNavigate();

  useEffect(() => {
    function onRequired() {
      navigate('/change-password', { replace: true });
    }
    window.addEventListener('password-change-required', onRequired);
    return () => window.removeEventListener('password-change-required', onRequired);
  }, [navigate]);

  return null;
}
