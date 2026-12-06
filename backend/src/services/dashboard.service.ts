import {
  DASHBOARD_SCOPES,
  PERMISSIONS,
  type DashboardScope,
  type DashboardStatsQuery,
  type DashboardStatsResponseDto,
  type Permission,
} from '../shared/index.js';
import { BadRequestError, ForbiddenError } from '../utils/errors.js';
import {
  computeActivityFeed,
  computeAttendanceStats,
  computeLeadsWidgets,
  computeLeaveSummary,
  computeTaskCompletion,
  computeTeamOverview,
  type AggregationWindow,
} from './dashboard-aggregators.service.js';
import {
  buildDashboardStatsCacheKey,
  readCachedDashboardStats,
  writeCachedDashboardStats,
} from './dashboard-cache.service.js';
import { getTeamPeerMemberIds } from './hr-scope.js';

export { getDashboardWidgets, updateDashboardWidgets } from './dashboard-widgets.service.js';

export function resolveDashboardScopeAccess(
  permissions: readonly Permission[],
  requestedScope?: DashboardScope,
): {
  effectiveScope: DashboardScope;
  availableScopes: DashboardScope[];
} {
  const hasAll = permissions.includes(PERMISSIONS.DASHBOARD_ALL);
  const hasTeam = permissions.includes(PERMISSIONS.DASHBOARD_TEAM) || hasAll;
  const hasSelf = permissions.includes(PERMISSIONS.DASHBOARD_SELF) || hasTeam;

  if (!hasSelf) {
    throw new ForbiddenError('Insufficient permissions to view dashboard');
  }

  if (requestedScope === DASHBOARD_SCOPES.ALL && !hasAll) {
    throw new ForbiddenError('Workspace analytics permission is required for all-workspace scope');
  }
  if (requestedScope === DASHBOARD_SCOPES.TEAM && !hasTeam) {
    throw new ForbiddenError('Team dashboard permission is required for team scope');
  }

  const availableScopes: DashboardScope[] = [];
  if (hasAll) {
    availableScopes.push(DASHBOARD_SCOPES.ALL);
  }
  if (hasTeam) {
    availableScopes.push(DASHBOARD_SCOPES.TEAM);
  }
  availableScopes.push(DASHBOARD_SCOPES.SELF);

  const defaultScope = hasAll
    ? DASHBOARD_SCOPES.ALL
    : hasTeam
      ? DASHBOARD_SCOPES.TEAM
      : DASHBOARD_SCOPES.SELF;

  return {
    effectiveScope: requestedScope ?? defaultScope,
    availableScopes,
  };
}

export function resolveDashboardDateWindow(query: {
  startDate?: string;
  endDate?: string;
}): AggregationWindow {
  const oneDayMs = 86_400_000;
  const todayIso = new Date().toISOString().slice(0, 10);
  const endDate = query.endDate ?? todayIso;
  const defaultStartMs = Date.parse(`${endDate}T00:00:00.000Z`) - 29 * oneDayMs;
  const startDate = query.startDate ?? new Date(defaultStartMs).toISOString().slice(0, 10);

  if (endDate < startDate) {
    throw new BadRequestError('End date must be on or after start date');
  }

  const startUtc = new Date(`${startDate}T00:00:00.000Z`);
  const endUtc = new Date(`${endDate}T23:59:59.999Z`);
  if (Number.isNaN(startUtc.getTime()) || Number.isNaN(endUtc.getTime())) {
    throw new BadRequestError('Invalid date range parameter');
  }

  const diffDays = Math.round((endUtc.getTime() - startUtc.getTime()) / oneDayMs);
  if (diffDays > 366) {
    throw new BadRequestError('Dashboard date range cannot exceed 366 days');
  }

  const snapshotDate = endDate < todayIso ? endDate : todayIso;

  return {
    startDate,
    endDate,
    todayIso,
    snapshotDate,
    startUtc,
    endUtc,
  };
}

export async function getDashboardStats(
  workspaceId: string,
  memberId: string,
  permissions: readonly Permission[],
  query: DashboardStatsQuery,
): Promise<DashboardStatsResponseDto> {
  const { effectiveScope, availableScopes } = resolveDashboardScopeAccess(permissions, query.scope);
  const window = resolveDashboardDateWindow(query);

  const canViewLeads =
    permissions.includes(PERMISSIONS.DASHBOARD_ALL) ||
    permissions.includes(PERMISSIONS.LEADS_READ) ||
    permissions.includes(PERMISSIONS.LEADS_WRITE) ||
    permissions.includes(PERMISSIONS.LEADS_MANAGE);
  const canViewChat =
    permissions.includes(PERMISSIONS.DASHBOARD_ALL) || permissions.includes(PERMISSIONS.CHAT_READ);
  const canViewKb =
    permissions.includes(PERMISSIONS.DASHBOARD_ALL) || permissions.includes(PERMISSIONS.KB_READ);

  const permSignature = [
    canViewLeads ? 'L' : 'x',
    canViewChat ? 'C' : 'x',
    canViewKb ? 'K' : 'x',
  ].join('');
  const actorKey = effectiveScope === DASHBOARD_SCOPES.ALL ? 'org' : memberId;
  const cacheKey = buildDashboardStatsCacheKey({
    workspaceId,
    scope: effectiveScope,
    actorKey,
    startDate: window.startDate,
    endDate: window.endDate,
    permSignature,
  });

  if (!query.refresh) {
    const cached = await readCachedDashboardStats(cacheKey);
    if (cached) {
      return {
        ...cached,
        cached: true,
      };
    }
  }

  const scopedMemberIds =
    effectiveScope === DASHBOARD_SCOPES.ALL
      ? null
      : effectiveScope === DASHBOARD_SCOPES.TEAM
        ? await getTeamPeerMemberIds(workspaceId, memberId)
        : [memberId];

  const [teamOverview, leaveSummary, leadsResult, taskCompletion, activityFeed] = await Promise.all(
    [
      computeTeamOverview(workspaceId, window, scopedMemberIds),
      computeLeaveSummary(workspaceId, window, scopedMemberIds),
      canViewLeads
        ? computeLeadsWidgets(workspaceId, window, scopedMemberIds)
        : Promise.resolve({ leadsFunnel: null, revenueMetrics: null }),
      computeTaskCompletion(workspaceId, window, scopedMemberIds),
      computeActivityFeed(workspaceId, window, {
        scopedMemberIds,
        canViewLeads,
        canViewChat,
        canViewKb,
      }),
    ],
  );

  const attendanceStats = await computeAttendanceStats(
    workspaceId,
    window,
    scopedMemberIds,
    teamOverview.totalMembers,
  );

  const response: DashboardStatsResponseDto = {
    scope: effectiveScope,
    availableScopes,
    startDate: window.startDate,
    endDate: window.endDate,
    cached: false,
    generatedAt: new Date().toISOString(),
    teamOverview,
    leaveSummary,
    attendanceStats,
    leadsFunnel: leadsResult.leadsFunnel,
    revenueMetrics: leadsResult.revenueMetrics,
    taskCompletion,
    activityFeed,
  };

  await writeCachedDashboardStats(cacheKey, response);
  return response;
}
