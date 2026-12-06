import {
  DASHBOARD_DATE_PRESETS,
  DASHBOARD_SCOPES,
  type DashboardDatePreset,
  type DashboardScope,
} from '../../shared';

export function resolvePresetDateWindow(
  preset: DashboardDatePreset,
  customStartDate: string,
  customEndDate: string,
): { startDate: string; endDate: string } {
  if (preset === DASHBOARD_DATE_PRESETS.CUSTOM && customStartDate && customEndDate) {
    return customEndDate >= customStartDate
      ? { startDate: customStartDate, endDate: customEndDate }
      : { startDate: customEndDate, endDate: customStartDate };
  }

  const oneDayMs = 86_400_000;
  const now = new Date();
  const endDate = now.toISOString().slice(0, 10);
  const daysBack =
    preset === DASHBOARD_DATE_PRESETS.SEVEN_DAYS
      ? 6
      : preset === DASHBOARD_DATE_PRESETS.NINETY_DAYS
        ? 89
        : 29;
  const startDate = new Date(now.getTime() - daysBack * oneDayMs).toISOString().slice(0, 10);
  return { startDate, endDate };
}

export function getDashboardScopeHeading(scope: DashboardScope): {
  title: string;
  description: string;
} {
  switch (scope) {
    case DASHBOARD_SCOPES.ALL:
      return {
        title: 'Admin Analytics Dashboard',
        description: 'Organization-wide metrics across teams, HR, pipeline revenue, and activity.',
      };
    case DASHBOARD_SCOPES.TEAM:
      return {
        title: 'Manager Team Dashboard',
        description: 'Live operational metrics scoped to members within your teams.',
      };
    case DASHBOARD_SCOPES.SELF:
      return {
        title: 'Personal Workspace Dashboard',
        description:
          'Your personal leaves, attendance, pipeline ownership, and checklist progress.',
      };
  }
}

export function getScopeTabLabel(scope: DashboardScope): string {
  switch (scope) {
    case DASHBOARD_SCOPES.ALL:
      return 'All Workspace';
    case DASHBOARD_SCOPES.TEAM:
      return 'My Teams';
    case DASHBOARD_SCOPES.SELF:
      return 'Personal';
  }
}

export function formatCompactCurrency(amount: number): string {
  if (amount >= 1_000_000) {
    return `$${(amount / 1_000_000).toFixed(1)}M`;
  }
  if (amount >= 1_000) {
    return `$${(amount / 1_000).toFixed(1)}k`;
  }
  return `$${amount.toLocaleString()}`;
}

export function formatMinutesLabel(minutes: number): string {
  if (minutes <= 0) {
    return '0h';
  }
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}
