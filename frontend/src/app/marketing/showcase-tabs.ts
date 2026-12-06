import {
  BarChart3,
  Briefcase,
  CalendarCheck2,
  FileText,
  MessageSquare,
} from 'lucide-react';

export type ShowcaseTabId = 'dashboard' | 'chat' | 'hr' | 'leads' | 'kb';

export interface ShowcaseTabMeta {
  id: ShowcaseTabId;
  label: string;
  caption: string;
  urlSlug: string;
  imageSrc: string;
  imageAlt: string;
  highlights: readonly string[];
  icon: typeof BarChart3;
}

export const SHOWCASE_TABS: readonly ShowcaseTabMeta[] = [
  {
    id: 'dashboard',
    label: 'Executive Dashboard',
    caption: 'Role-scoped KPI telemetry, funnel conversion & Redis-cached company analytics',
    urlSlug: 'dashboard',
    imageSrc: '/previews/dashboard.png',
    imageAlt:
      'TeamForge real Executive Dashboard displaying member engagement, attendance, leave requests, closed-won revenue, and pipeline bar charts',
    highlights: [
      'Organization, team, and personal telemetry scopes',
      'Live funnel conversion and closed-won revenue charts',
      'Redis 5-minute metric caching with PostgreSQL health readout',
    ],
    icon: BarChart3,
  },
  {
    id: 'chat',
    label: 'Team Chat',
    caption: 'Real-time channels, DMs, pinned announcements, threads & markdown synced over Socket.io',
    urlSlug: 'chat/engineering',
    imageSrc: '/previews/chat.png',
    imageAlt:
      'TeamForge real Team Chat view showing #engineering channel messages, pinned updates, emoji reactions, and rich markdown composer',
    highlights: [
      'Public, private, and department-scoped channels',
      'Threaded replies, pinned announcements & emoji reactions',
      'Redis pub/sub fanout across horizontally scaled servers',
    ],
    icon: MessageSquare,
  },
  {
    id: 'hr',
    label: 'HR Portal',
    caption: 'Leave balances, approval queues, company holiday calendars & daily attendance',
    urlSlug: 'hr',
    imageSrc: '/previews/hr.png',
    imageAlt:
      'TeamForge real HR Portal displaying Annual, Sick, and Personal leave balances, pending approval queue, and upcoming company holidays',
    highlights: [
      'Live leave balance tracking across custom policies',
      'One-click manager leave approval & audit notes',
      'Shared holiday calendar synced with daily attendance logs',
    ],
    icon: CalendarCheck2,
  },
  {
    id: 'leads',
    label: 'CRM Pipeline',
    caption: 'Drag-and-drop Kanban stages, lead scoring badges, CSV tools & pipeline analytics',
    urlSlug: 'leads',
    imageSrc: '/previews/leads.png',
    imageAlt:
      'TeamForge real CRM Leads Pipeline Kanban board with New, Contacted, Qualified, and Proposal stages and lead scores',
    highlights: [
      'Configurable pipeline stages with real-time deal totals',
      'Automated lead scoring badges and multi-filter bar',
      'CSV import/export & stage conversion velocity analytics',
    ],
    icon: Briefcase,
  },
  {
    id: 'kb',
    label: 'Knowledge Base',
    caption: 'Tiptap rich-text handbook, team scoping, announcements & version history diffs',
    urlSlug: 'kb/production-incident-runbook-v4',
    imageSrc: '/previews/kb.png',
    imageAlt:
      'TeamForge real Knowledge Base editor showing Production Incident Runbook v4, team scoping, version v4 controls, and page comments',
    highlights: [
      'Tiptap rich-text and Markdown authoring modes',
      'Draft -> in-review -> published governance & version history',
      'Pin critical runbooks as company-wide announcement banners',
    ],
    icon: FileText,
  },
];

export function scrollToElementSafely(elementId: string): void {
  const target = document.getElementById(elementId);
  if (target && typeof target.scrollIntoView === 'function') {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
