import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { SiteHeader } from './SiteHeader';
import { AppSidebar } from './AppSidebar';
import { IncomingCallOverlay } from './IncomingCallOverlay';
import { SidebarProvider, SidebarInset } from '../ui/sidebar';
import { TooltipProvider } from '../ui/tooltip';
import { WorkspaceProvider } from '../../contexts/WorkspaceContext';
import { WorkspaceWelcomeToast } from './WorkspaceWelcomeToast';
import { ErrorBoundary } from '../errors/ErrorBoundary';

export function DashboardLayout() {
  const { pathname } = useLocation();

  return (
    <TooltipProvider>
      <WorkspaceProvider>
        <SidebarProvider>
          <div className="flex h-screen w-full">
            <AppSidebar />
            <SidebarInset className="flex flex-col flex-1 min-w-0">
              <IncomingCallOverlay />
              <WorkspaceWelcomeToast />
              <SiteHeader />
              <main className="flex-1 overflow-auto">
                <ErrorBoundary resetKey={pathname}>
                  {/* Las rutas pesadas son lazy: el fallback vive dentro del layout
                      para que la barra lateral no parpadee mientras carga el chunk. */}
                  <Suspense
                    fallback={
                      <div
                        role="status"
                        className="flex min-h-[50vh] items-center justify-center text-sm text-muted-foreground"
                      >
                        Cargando…
                      </div>
                    }
                  >
                    <Outlet />
                  </Suspense>
                </ErrorBoundary>
              </main>
            </SidebarInset>
          </div>
        </SidebarProvider>
      </WorkspaceProvider>
    </TooltipProvider>
  );
}
