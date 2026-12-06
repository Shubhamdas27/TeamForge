import { UserButton } from '@clerk/react';
import { Bell, Compass, Keyboard, Menu, MessageSquarePlus, Search } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { isClerkConfigured } from '@/constants';
import { useAuthStore, useChatStore, useUiStore } from '@/stores';
import { Avatar, Badge, Button, FeedbackModal, ThemeToggle } from '@/components/ui';
import { NotificationCenter } from '../notifications';

const MODULE_LABELS: Record<string, string> = {
  dashboard: 'Dashboard',
  chat: 'Chat',
  teams: 'Teams',
  hr: 'HR Portal',
  leads: 'Leads Pipeline',
  kb: 'Knowledge Base',
  settings: 'Settings & Billing',
};

export function HeaderBar() {
  const activeModule = useUiStore((state) => state.activeModule);
  const toggleMobileSidebar = useUiStore((state) => state.toggleMobileSidebar);
  const setShortcutsModalOpen = useUiStore((state) => state.setShortcutsModalOpen);
  const setTourOpen = useUiStore((state) => state.setTourOpen);
  const setSearchModalOpen = useChatStore((state) => state.setSearchModalOpen);
  const user = useAuthStore((state) => state.user);
  const clerkReady = isClerkConfigured();
  const [feedbackOpen, setFeedbackOpen] = useState(false);

  return (
    <header className="flex h-12 shrink-0 items-center justify-between border-b border-border bg-bg-primary px-3 sm:px-4">
      <div className="flex items-center gap-2 sm:gap-3">
        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0 md:hidden"
          aria-label="Open navigation menu"
          onClick={toggleMobileSidebar}
        >
          <Menu className="h-4 w-4" />
        </Button>

        <h1 className="text-sm font-semibold text-text-primary">
          {MODULE_LABELS[activeModule] ?? 'TeamForge'}
        </h1>
        <Badge variant="success">v1.0</Badge>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2">
        <Button
          variant="secondary"
          size="sm"
          aria-label="Search workspace"
          onClick={() => {
            setSearchModalOpen(true);
          }}
        >
          <Search className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Search</span>
          <kbd className="hidden rounded bg-bg-tertiary px-1 text-[10px] text-text-muted sm:inline">
            Cmd+K
          </kbd>
        </Button>

        <Link to="/pricing" className="hidden sm:inline-flex">
          <Button variant="ghost" size="sm">
            Plans
          </Button>
        </Link>

        <Button
          variant="ghost"
          size="sm"
          className="hidden h-8 w-8 p-0 sm:inline-flex"
          aria-label="Send feedback"
          title="Send product feedback"
          onClick={() => {
            setFeedbackOpen(true);
          }}
        >
          <MessageSquarePlus className="h-4 w-4" />
        </Button>

        <Button
          variant="ghost"
          size="sm"
          className="hidden h-8 w-8 p-0 sm:inline-flex"
          aria-label="Keyboard shortcuts"
          title="Keyboard shortcuts (Cmd/Ctrl + /)"
          onClick={() => {
            setShortcutsModalOpen(true);
          }}
        >
          <Keyboard className="h-4 w-4" />
        </Button>

        <Button
          variant="ghost"
          size="sm"
          className="h-8 w-8 p-0"
          aria-label="Workspace tour"
          title="Open onboarding walkthrough"
          onClick={() => {
            setTourOpen(true);
          }}
        >
          <Compass className="h-4 w-4" />
        </Button>

        {clerkReady ? (
          <NotificationCenter />
        ) : (
          <Button variant="ghost" size="sm" aria-label="Notifications" disabled>
            <Bell className="h-4 w-4" />
          </Button>
        )}

        <ThemeToggle />

        {clerkReady ? <UserButton /> : <Avatar name={user?.email ?? 'Guest'} size="sm" />}
      </div>

      <FeedbackModal
        open={feedbackOpen}
        onClose={() => {
          setFeedbackOpen(false);
        }}
      />
    </header>
  );
}
