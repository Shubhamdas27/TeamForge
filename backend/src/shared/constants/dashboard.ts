export const DASHBOARD_SCOPES = {
  SELF: 'self',
  TEAM: 'team',
  ALL: 'all',
} as const;

export type DashboardScope = (typeof DASHBOARD_SCOPES)[keyof typeof DASHBOARD_SCOPES];

export const DASHBOARD_WIDGET_IDS = {
  TEAM_OVERVIEW: 'team_overview',
  LEAVE_SUMMARY: 'leave_summary',
  ATTENDANCE_STATS: 'attendance_stats',
  LEADS_FUNNEL: 'leads_funnel',
  REVENUE_METRICS: 'revenue_metrics',
  TASK_COMPLETION: 'task_completion',
  ACTIVITY_FEED: 'activity_feed',
} as const;

export type DashboardWidgetId = (typeof DASHBOARD_WIDGET_IDS)[keyof typeof DASHBOARD_WIDGET_IDS];

export const ALL_DASHBOARD_WIDGET_IDS: readonly DashboardWidgetId[] =
  Object.values(DASHBOARD_WIDGET_IDS);

export const DASHBOARD_DATE_PRESETS = {
  SEVEN_DAYS: '7d',
  THIRTY_DAYS: '30d',
  NINETY_DAYS: '90d',
  CUSTOM: 'custom',
} as const;

export type DashboardDatePreset =
  (typeof DASHBOARD_DATE_PRESETS)[keyof typeof DASHBOARD_DATE_PRESETS];

export const DASHBOARD_CACHE_TTL_SECONDS = 300;

export interface DashboardWidgetMetadata {
  id: DashboardWidgetId;
  label: string;
  description: string;
  defaultEnabled: boolean;
  defaultPosition: number;
}

export const DEFAULT_DASHBOARD_WIDGETS: readonly DashboardWidgetMetadata[] = [
  {
    id: DASHBOARD_WIDGET_IDS.TEAM_OVERVIEW,
    label: 'Team Overview',
    description: 'Member headcount, period engagement, teams, and pending invites',
    defaultEnabled: true,
    defaultPosition: 0,
  },
  {
    id: DASHBOARD_WIDGET_IDS.LEAVE_SUMMARY,
    label: 'Leave Summary',
    description: 'Pending requests, upcoming approved leaves, and leave balance distribution',
    defaultEnabled: true,
    defaultPosition: 1,
  },
  {
    id: DASHBOARD_WIDGET_IDS.ATTENDANCE_STATS,
    label: 'Attendance Stats',
    description: 'Daily present, late, absent, and on-leave tracking with trend chart',
    defaultEnabled: true,
    defaultPosition: 2,
  },
  {
    id: DASHBOARD_WIDGET_IDS.LEADS_FUNNEL,
    label: 'Leads Funnel',
    description: 'Leads count, pipeline value, and conversion rate across stages',
    defaultEnabled: true,
    defaultPosition: 3,
  },
  {
    id: DASHBOARD_WIDGET_IDS.REVENUE_METRICS,
    label: 'Revenue Metrics',
    description: 'Won deal values, average deal size, and monthly pipeline vs revenue trend',
    defaultEnabled: true,
    defaultPosition: 4,
  },
  {
    id: DASHBOARD_WIDGET_IDS.TASK_COMPLETION,
    label: 'Task Completion',
    description: 'Onboarding checklist items and performance review submission completion',
    defaultEnabled: true,
    defaultPosition: 5,
  },
  {
    id: DASHBOARD_WIDGET_IDS.ACTIVITY_FEED,
    label: 'Recent Activity',
    description: 'Cross-module feed spanning chat, leave requests, leads, reviews, and wiki',
    defaultEnabled: true,
    defaultPosition: 6,
  },
] as const;
