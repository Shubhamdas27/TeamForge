import {
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  Calendar,
  CalendarCheck2,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  CreditCard,
  FileText,
  Hash,
  LayoutDashboard,
  ListFilter,
  PlusSquare,
  Settings,
  Shield,
  SlidersHorizontal,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { type ComponentType } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { APP_MODULES, isClerkConfigured, type AppModule } from '@/constants';
import { useTeamTreeQuery } from '@/hooks';
import { useUiStore, useWorkspaceStore } from '@/stores';
import { cn } from '@/utils';
import { SidebarChatSection } from '../chat';
import { Badge, Button } from '@/components/ui';
import { TeamTreeNav } from '../teams';

interface SidebarLinkItem {
  label: string;
  to: string;
  tag?: string;
}

const SIDEBAR_CONTENT: Record<AppModule, { title: string; items: readonly SidebarLinkItem[] }> = {
  [APP_MODULES.DASHBOARD]: {
    title: 'Overview',
    items: [
      { label: 'Workspace Home', to: '/dashboard' },
      { label: 'Teams & Hierarchy', to: '/teams' },
      { label: 'Members & Invites', to: '/members' },
      { label: 'Roles & Settings', to: '/settings' },
      { label: 'Plans & Pricing', to: '/pricing' },
      { label: 'Create Workspace', to: '/workspaces/new' },
    ],
  },
  [APP_MODULES.CHAT]: {
    title: 'Channels',
    items: [
      { label: 'general', to: '/chat', tag: 'Phase 2' },
      { label: 'announcements', to: '/chat', tag: 'Phase 2' },
    ],
  },
  [APP_MODULES.TEAMS]: {
    title: 'Organization',
    items: [
      { label: 'All Teams', to: '/teams' },
      { label: 'Members Directory', to: '/members' },
      { label: 'Roles & Access', to: '/settings' },
    ],
  },
  [APP_MODULES.HR]: {
    title: 'HR Portal',
    items: [
      { label: 'Leave Dashboard', to: '/hr' },
      { label: 'Approvals Queue', to: '/hr/approvals' },
      { label: 'Holiday Calendar', to: '/hr/holidays' },
      { label: 'Attendance Log', to: '/hr/attendance' },
      { label: 'Payroll', to: '/hr/payroll' },
      { label: 'Performance Reviews', to: '/hr/reviews' },
      { label: 'Onboarding', to: '/hr/onboarding' },
      { label: 'Leave Policies', to: '/hr/policies' },
    ],
  },
  [APP_MODULES.LEADS]: {
    title: 'Leads Pipeline',
    items: [
      { label: 'Kanban Board', to: '/leads' },
      { label: 'Lead List', to: '/leads/list' },
      { label: 'Pipeline Analytics', to: '/leads/analytics' },
      { label: 'Pipeline Config', to: '/leads/settings' },
    ],
  },
  [APP_MODULES.KB]: {
    title: 'Knowledge Base',
    items: [{ label: 'Workspace Wiki', to: '/kb' }],
  },
  [APP_MODULES.SETTINGS]: {
    title: 'Workspace Settings',
    items: [
      { label: 'General & Roles', to: '/settings' },
      { label: 'Notifications & Calendar', to: '/settings/notifications' },
      { label: 'Billing & Usage', to: '/settings/billing' },
      { label: 'Pricing Plans', to: '/pricing' },
      { label: 'Members Directory', to: '/members' },
      { label: 'New Workspace', to: '/workspaces/new' },
    ],
  },
};

function SidebarTeamTreeSection() {
  const { teamId } = useParams<{ teamId: string }>();
  const { data: tree = [], isLoading } = useTeamTreeQuery();

  return (
    <div className="mt-3 border-t border-border pt-3">
      <div className="px-2 py-1 text-[11px] font-semibold tracking-wider text-text-muted uppercase">
        Team Tree
      </div>
      {isLoading ? (
        <p className="px-2 py-1 text-xs text-text-muted">Loading hierarchy...</p>
      ) : tree.length === 0 ? (
        <p className="px-2 py-1 text-xs text-text-muted">No teams created yet.</p>
      ) : (
        <TeamTreeNav nodes={tree} activeTeamId={teamId} compact />
      )}
    </div>
  );
}

function resolveSidebarIcon(
  to: string,
  activeModule: AppModule,
): ComponentType<{ className?: string }> {
  if (to === '/dashboard') return LayoutDashboard;
  if (to === '/teams') return Users;
  if (to === '/members') return UserCheck;
  if (to === '/pricing' || to === '/settings/billing') return CreditCard;
  if (to === '/workspaces/new') return PlusSquare;
  if (to === '/settings') return Settings;
  if (to === '/settings/notifications') return Bell;
  if (to === '/hr') return CalendarCheck2;
  if (to === '/hr/approvals') return ClipboardCheck;
  if (to === '/hr/holidays') return Calendar;
  if (to === '/hr/attendance') return CalendarCheck2;
  if (to === '/hr/payroll') return Wallet;
  if (to === '/hr/reviews') return FileText;
  if (to === '/hr/onboarding') return BookOpen;
  if (to === '/hr/policies') return SlidersHorizontal;
  if (to === '/leads') return Briefcase;
  if (to === '/leads/list') return ListFilter;
  if (to === '/leads/analytics') return BarChart3;
  if (to === '/leads/settings') return SlidersHorizontal;
  if (to === '/kb') return BookOpen;
  if (activeModule === APP_MODULES.CHAT) return Hash;
  if (activeModule === APP_MODULES.TEAMS) return Users;
  if (activeModule === APP_MODULES.SETTINGS) return Shield;
  return LayoutDashboard;
}

export function Sidebar() {
  const { pathname } = useLocation();
  const activeModule = useUiStore((state) => state.activeModule);
  const sidebarCollapsed = useUiStore((state) => state.sidebarCollapsed);
  const mobileSidebarOpen = useUiStore((state) => state.mobileSidebarOpen);
  const setMobileSidebarOpen = useUiStore((state) => state.setMobileSidebarOpen);
  const toggleSidebar = useUiStore((state) => state.toggleSidebar);
  const workspaces = useWorkspaceStore((state) => state.workspaces);
  const activeWorkspaceId = useWorkspaceStore((state) => state.activeWorkspaceId);

  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId);
  const section = SIDEBAR_CONTENT[activeModule];
  const showTeamTree = activeModule === APP_MODULES.TEAMS && isClerkConfigured();
  const showChatChannels = activeModule === APP_MODULES.CHAT && isClerkConfigured();

  return (
    <aside
      aria-label="Context sidebar"
      className={cn(
        'fixed inset-y-0 left-12 z-40 flex h-full shrink-0 flex-col border-r border-border bg-bg-secondary transition-transform duration-200 md:static md:translate-x-0 md:transition-all',
        mobileSidebarOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-[120%] md:translate-x-0',
        sidebarCollapsed ? 'w-12' : 'w-60',
      )}
    >
      <div className="flex h-12 items-center justify-between border-b border-border px-3">
        {!sidebarCollapsed && (
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-text-primary">
              {activeWorkspace?.name ?? 'TeamForge'}
            </p>
            <p className="truncate text-[11px] text-text-muted">{section.title}</p>
          </div>
        )}
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleSidebar}
          aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="h-7 w-7 p-0"
        >
          {sidebarCollapsed ? (
            <ChevronRight className="h-4 w-4" />
          ) : (
            <ChevronLeft className="h-4 w-4" />
          )}
        </Button>
      </div>

      {!sidebarCollapsed && (
        <div className="flex flex-1 flex-col gap-1 overflow-y-auto p-2">
          {showChatChannels ? (
            <SidebarChatSection />
          ) : (
            <>
              <div className="px-2 py-1 text-[11px] font-semibold tracking-wider text-text-muted uppercase">
                {section.title}
              </div>
              {section.items.map((item) => {
                const Icon = resolveSidebarIcon(item.to, activeModule);
                const isActive = pathname === item.to;
                return (
                  <Link
                    key={item.label}
                    to={item.to}
                    onClick={() => {
                      setMobileSidebarOpen(false);
                    }}
                    className={cn(
                      'flex items-center justify-between rounded-md px-2.5 py-1.5 text-sm transition-colors',
                      isActive
                        ? 'bg-primary/10 font-medium text-primary'
                        : 'text-text-secondary hover:bg-bg-tertiary hover:text-text-primary',
                    )}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <Icon
                        className={cn(
                          'h-3.5 w-3.5 shrink-0',
                          isActive ? 'text-primary' : 'text-on-surface-muted',
                        )}
                      />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.tag && <Badge variant="default">{item.tag}</Badge>}
                  </Link>
                );
              })}

              {showTeamTree && <SidebarTeamTreeSection />}
            </>
          )}
        </div>
      )}
    </aside>
  );
}
