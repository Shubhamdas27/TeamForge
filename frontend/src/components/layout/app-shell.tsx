import { useAuth } from '@clerk/react';
import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { APP_MODULES, isClerkConfigured, type AppModule } from '@/constants';
import { useCurrentMemberQuery, useKeyboardShortcuts, useWorkspacesQuery } from '@/hooks';
import { useUiStore } from '@/stores';
import { cn } from '@/utils';
import { UpgradePromptModal } from '../billing';
import { ChatRealtimeBridge } from '../chat';
import { ErrorBoundary, KeyboardShortcutsModal, OnboardingTourModal, Skeleton } from '@/components/ui';
import { HeaderBar } from './header-bar';
import { Sidebar } from './sidebar';
import { WorkspaceBar } from './workspace-bar';

function resolveModuleFromPath(pathname: string): AppModule | null {
  if (pathname.startsWith('/teams') || pathname.startsWith('/members')) {
    return APP_MODULES.TEAMS;
  }
  if (pathname.startsWith('/chat')) {
    return APP_MODULES.CHAT;
  }
  if (pathname.startsWith('/hr')) {
    return APP_MODULES.HR;
  }
  if (pathname.startsWith('/leads')) {
    return APP_MODULES.LEADS;
  }
  if (pathname.startsWith('/kb')) {
    return APP_MODULES.KB;
  }
  if (pathname.startsWith('/settings') || pathname.startsWith('/pricing')) {
    return APP_MODULES.SETTINGS;
  }
  if (pathname.startsWith('/dashboard')) {
    return APP_MODULES.DASHBOARD;
  }
  return null;
}

function WorkspaceSessionBootloader() {
  const { getToken, isSignedIn } = useAuth();
  useWorkspacesQuery(getToken, Boolean(isSignedIn));
  useCurrentMemberQuery();
  return null;
}

export function AppShell() {
  const location = useLocation();
  const setActiveModule = useUiStore((state) => state.setActiveModule);
  const mobileSidebarOpen = useUiStore((state) => state.mobileSidebarOpen);
  const setMobileSidebarOpen = useUiStore((state) => state.setMobileSidebarOpen);
  const clerkReady = isClerkConfigured();
  const isChatRoute = location.pathname.startsWith('/chat');
  const isWideRoute = isChatRoute || location.pathname === '/leads';

  useKeyboardShortcuts();

  useEffect(() => {
    const matched = resolveModuleFromPath(location.pathname);
    if (matched) {
      setActiveModule(matched);
    }
    setMobileSidebarOpen(false);
  }, [location.pathname, setActiveModule, setMobileSidebarOpen]);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-bg-primary text-text-primary">
      {clerkReady && (
        <>
          <WorkspaceSessionBootloader />
          <ChatRealtimeBridge />
        </>
      )}
      <WorkspaceBar />
      {mobileSidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={() => {
            setMobileSidebarOpen(false);
          }}
          className="fixed inset-0 z-30 bg-black/50 md:hidden"
        />
      )}
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <HeaderBar />
        <main
          className={cn(
            'min-h-0 flex-1',
            isChatRoute
              ? 'flex flex-col overflow-hidden'
              : 'overflow-y-auto bg-neutral-50/70 p-4 dark:bg-bg-primary sm:p-6',
          )}
        >
          <div
            className={cn(
              isChatRoute
                ? 'flex min-h-0 flex-1 flex-col'
                : isWideRoute
                  ? 'w-full'
                  : 'mx-auto max-w-[1240px]',
            )}
          >
            <ErrorBoundary fallbackTitle="Workspace view encountered an error">
              <Suspense
                fallback={
                  <div className="space-y-4">
                    <Skeleton className="h-8 w-48" />
                    <Skeleton className="h-32 w-full" />
                  </div>
                }
              >
                <Outlet />
              </Suspense>
            </ErrorBoundary>
          </div>
        </main>
      </div>
      <UpgradePromptModal />
      <KeyboardShortcutsModal />
      <OnboardingTourModal />
    </div>
  );
}
