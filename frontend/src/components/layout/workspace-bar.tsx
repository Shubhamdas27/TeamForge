import {
  Briefcase,
  CalendarDays,
  FileText,
  LayoutDashboard,
  MessageSquare,
  Plus,
  Settings,
  Users,
} from 'lucide-react';
import { type ComponentType } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { TeamForgeMark } from '@/components/ui';
import { APP_MODULES, type AppModule } from '@/constants';
import { useUiStore, useWorkspaceStore } from '@/stores';
import { cn } from '@/utils';

interface NavModuleItem {
  id: AppModule;
  label: string;
  to: string;
  icon: ComponentType<{ className?: string }>;
}

const NAV_MODULES: readonly NavModuleItem[] = [
  { id: APP_MODULES.DASHBOARD, label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard },
  { id: APP_MODULES.CHAT, label: 'Chat', to: '/chat', icon: MessageSquare },
  { id: APP_MODULES.TEAMS, label: 'Teams', to: '/teams', icon: Users },
  { id: APP_MODULES.HR, label: 'HR Portal', to: '/hr', icon: CalendarDays },
  { id: APP_MODULES.LEADS, label: 'Leads', to: '/leads', icon: Briefcase },
  { id: APP_MODULES.KB, label: 'Knowledge Base', to: '/kb', icon: FileText },
  { id: APP_MODULES.SETTINGS, label: 'Settings', to: '/settings', icon: Settings },
];

export function WorkspaceBar() {
  const location = useLocation();
  const setActiveModule = useUiStore((state) => state.setActiveModule);
  const workspaces = useWorkspaceStore((state) => state.workspaces);
  const activeWorkspaceId = useWorkspaceStore((state) => state.activeWorkspaceId);

  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId);
  const workspaceInitial = (activeWorkspace?.name[0] ?? 'T').toUpperCase();

  return (
    <aside
      aria-label="Workspace navigation"
      className="flex h-full w-12 shrink-0 flex-col items-center justify-between border-r border-border bg-bg-primary py-3"
    >
      <div className="flex flex-col items-center gap-2">
        <Link
          to="/dashboard"
          title={activeWorkspace?.name ?? 'TeamForge'}
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent text-xs font-bold text-accent-foreground transition-opacity hover:opacity-90"
        >
          {activeWorkspace ? workspaceInitial : <TeamForgeMark variant="badge" size="lg" decorative />}
        </Link>

        <div className="my-1 h-px w-6 bg-border" />

        <nav className="flex flex-col items-center gap-1.5" aria-label="Modules">
          {NAV_MODULES.map((item) => {
            const Icon = item.icon;
            const isActive =
              location.pathname.startsWith(item.to) ||
              (item.id === APP_MODULES.TEAMS && location.pathname.startsWith('/members'));
            return (
              <Link
                key={item.id}
                to={item.to}
                title={item.label}
                aria-label={item.label}
                onClick={() => {
                  setActiveModule(item.id);
                }}
                className={cn(
                  'flex h-9 w-9 items-center justify-center rounded-md transition-colors duration-150',
                  isActive
                    ? 'bg-bg-tertiary text-accent'
                    : 'text-text-secondary hover:bg-bg-secondary hover:text-text-primary',
                )}
              >
                <Icon className="h-5 w-5" />
              </Link>
            );
          })}
        </nav>
      </div>

      <Link
        to="/workspaces/new"
        title="Create workspace"
        aria-label="Create workspace"
        className="flex h-8 w-8 items-center justify-center rounded-md border border-border text-text-secondary transition-colors hover:bg-bg-secondary hover:text-text-primary"
      >
        <Plus className="h-4 w-4" />
      </Link>
    </aside>
  );
}
