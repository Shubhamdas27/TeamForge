import { useAuth } from '@clerk/react';
import {
  Activity,
  CalendarClock,
  CheckCircle2,
  Clock,
  DollarSign,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  DASHBOARD_SCOPES,
  DASHBOARD_WIDGET_IDS,
  DEFAULT_DASHBOARD_WIDGETS,
  PERMISSIONS,
  type DashboardWidgetId,
  type DashboardWidgetPreferenceDto,
} from '../../shared';
import {
  BoardFilterBar,
  SegmentedControl,
  SegmentedControlItem,
} from '@/components/boardui';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Skeleton,
} from '@/components/ui';
import {
  ActivityFeed,
  AttendanceTrendCard,
  DateRangePicker,
  LeadsFunnelChartCard,
  LeaveSummaryPieCard,
  RevenueMetricsCard,
  StatCard,
  TaskCompletionCard,
  WidgetConfigModal,
  formatCompactCurrency,
  formatMinutesLabel,
  getDashboardScopeHeading,
  getScopeTabLabel,
  resolvePresetDateWindow,
} from '../../components/dashboard';
import {
  useCurrentMemberQuery,
  useDashboardStatsQuery,
  useDashboardWidgetsQuery,
  useHealthQuery,
  useUpdateDashboardWidgetsMutation,
  useWorkspacesQuery,
} from '../../hooks';
import { hasPermission } from '../../hooks/use-workspace-api';
import { useDashboardStore, useWorkspaceStore } from '../../stores';
import { cn } from '../../utils/cn';

const FALLBACK_WIDGET_PREFERENCES: DashboardWidgetPreferenceDto[] = DEFAULT_DASHBOARD_WIDGETS.map(
  (meta) => ({
    id: meta.id,
    enabled: meta.defaultEnabled,
    position: meta.defaultPosition,
  }),
);

export function DashboardPage() {
  const { getToken, isSignedIn } = useAuth();
  const { data: health } = useHealthQuery();
  const { data: workspaces } = useWorkspacesQuery(getToken, Boolean(isSignedIn));
  const activeWorkspaceId = useWorkspaceStore((state) => state.activeWorkspaceId);
  const setActiveWorkspaceId = useWorkspaceStore((state) => state.setActiveWorkspaceId);

  const selectedScope = useDashboardStore((state) => state.selectedScope);
  const datePreset = useDashboardStore((state) => state.datePreset);
  const customStartDate = useDashboardStore((state) => state.customStartDate);
  const customEndDate = useDashboardStore((state) => state.customEndDate);
  const widgetConfigOpen = useDashboardStore((state) => state.widgetConfigOpen);
  const setSelectedScope = useDashboardStore((state) => state.setSelectedScope);
  const setDatePreset = useDashboardStore((state) => state.setDatePreset);
  const setCustomDateRange = useDashboardStore((state) => state.setCustomDateRange);
  const setWidgetConfigOpen = useDashboardStore((state) => state.setWidgetConfigOpen);

  const { startDate, endDate } = resolvePresetDateWindow(
    datePreset,
    customStartDate,
    customEndDate,
  );

  const { data: currentMember } = useCurrentMemberQuery();
  const canConfigureWidgets = hasPermission(currentMember?.permissions, PERMISSIONS.DASHBOARD_ALL);

  const {
    data: stats,
    isLoading: isStatsLoading,
    isFetching: isStatsFetching,
    refetch: refetchStats,
  } = useDashboardStatsQuery({
    scope: selectedScope,
    startDate,
    endDate,
  });

  const { data: widgetsConfig } = useDashboardWidgetsQuery();
  const updateWidgets = useUpdateDashboardWidgetsMutation();

  const activeWorkspace = workspaces?.find((w) => w.id === activeWorkspaceId) ?? workspaces?.[0];
  const activeScope = stats?.scope ?? selectedScope ?? DASHBOARD_SCOPES.SELF;
  const heading = getDashboardScopeHeading(activeScope);

  const resolvedWidgets = [...(widgetsConfig?.widgets ?? FALLBACK_WIDGET_PREFERENCES)].sort(
    (a, b) => a.position - b.position,
  );
  const enabledWidgetSet = new Set(resolvedWidgets.filter((w) => w.enabled).map((w) => w.id));
  const isWidgetEnabled = (id: DashboardWidgetId): boolean => enabledWidgetSet.has(id);

  const orderedDetailPanels = resolvedWidgets.filter(
    (w) => w.enabled && w.id !== DASHBOARD_WIDGET_IDS.TEAM_OVERVIEW,
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 flex flex-wrap items-center gap-2">
            {activeWorkspace ? <Badge variant="info">{activeWorkspace.name}</Badge> : null}
            {stats?.cached ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-outline bg-neutral-50 px-[10px] py-[4px] text-xs font-medium text-on-surface-muted leading-none">
                <span className="h-1.5 w-1.5 rounded-full bg-success" />
                <span>Cached 5m</span>
              </span>
            ) : null}
          </div>
          <h2 className="font-heading text-2xl font-bold tracking-[-0.03em] text-secondary sm:text-[36px] sm:leading-[43px] sm:tracking-[-1.12px]">
            {heading.title}
          </h2>
          <p className="mt-1.5 text-sm text-on-surface-muted">{heading.description}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {canConfigureWidgets ? (
            <Button
              variant="secondary"
              size="md"
              className="h-10 rounded-md px-4"
              onClick={() => {
                setWidgetConfigOpen(true);
              }}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>Configure Widgets</span>
            </Button>
          ) : null}

          <Link to="/workspaces/new">
            <Button variant="primary" size="md" className="h-10 rounded-md px-4 font-semibold">
              New Workspace
            </Button>
          </Link>
        </div>
      </div>

      <BoardFilterBar
        className="border-outline bg-surface shadow-[0_1px_0_0_var(--shadow)]"
        leading={
          <SegmentedControl
            aria-label="Dashboard role scope"
            selectedKeys={[activeScope]}
            onSelectionChange={(keys) => {
              const next = keys.values().next().value;
              if (typeof next === 'string') {
                setSelectedScope(next as typeof activeScope);
              }
            }}
          >
            {(stats?.availableScopes ?? [DASHBOARD_SCOPES.SELF]).map((scopeOption) => (
              <SegmentedControlItem key={scopeOption} id={scopeOption}>
                {getScopeTabLabel(scopeOption)}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        }
        trailing={
          <DateRangePicker
            preset={datePreset}
            startDate={startDate}
            endDate={endDate}
            isFetching={isStatsFetching}
            onPresetChange={setDatePreset}
            onCustomRangeChange={setCustomDateRange}
            onRefresh={() => {
              void refetchStats();
            }}
          />
        }
      />

      {isStatsLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-36 w-full" />
          <Skeleton className="h-36 w-full" />
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {isWidgetEnabled(DASHBOARD_WIDGET_IDS.TEAM_OVERVIEW) && stats?.teamOverview ? (
              <StatCard
                title={activeScope === DASHBOARD_SCOPES.SELF ? 'My Engagement' : 'Team Overview'}
                value={stats.teamOverview.totalMembers}
                subtitle={`${stats.teamOverview.activeInPeriod} active · ${stats.teamOverview.inactiveInPeriod} inactive · ${stats.teamOverview.teamCount} teams`}
                badgeText={
                  stats.teamOverview.invitedPending > 0
                    ? `${stats.teamOverview.invitedPending} invited`
                    : undefined
                }
                badgeVariant="info"
                icon={<Users className="h-4 w-4" />}
                tone="accent"
                sparkline={stats.teamOverview.sparkline}
              />
            ) : null}

            {isWidgetEnabled(DASHBOARD_WIDGET_IDS.ATTENDANCE_STATS) && stats?.attendanceStats ? (
              <StatCard
                title="Present Today"
                value={stats.attendanceStats.presentCount + stats.attendanceStats.lateCount}
                subtitle={`${stats.attendanceStats.absentCount} absent · avg ${formatMinutesLabel(stats.attendanceStats.averageMinutesWorked)}`}
                badgeText={
                  stats.attendanceStats.lateCount > 0
                    ? `${stats.attendanceStats.lateCount} late`
                    : 'On time'
                }
                badgeVariant={stats.attendanceStats.lateCount > 0 ? 'warning' : 'success'}
                icon={<Clock className="h-4 w-4" />}
                tone="success"
                sparkline={stats.attendanceStats.sparkline}
              />
            ) : null}

            {isWidgetEnabled(DASHBOARD_WIDGET_IDS.LEAVE_SUMMARY) && stats?.leaveSummary ? (
              <StatCard
                title="Leave Requests"
                value={stats.leaveSummary.pendingCount}
                subtitle={`${stats.leaveSummary.approvedUpcomingCount} upcoming · ${stats.leaveSummary.remainingDaysTotal}d left`}
                badgeText={stats.leaveSummary.pendingCount > 0 ? 'Pending review' : 'Clear'}
                badgeVariant={stats.leaveSummary.pendingCount > 0 ? 'warning' : 'default'}
                icon={<CalendarClock className="h-4 w-4" />}
                tone="warning"
                sparkline={stats.leaveSummary.sparkline}
              />
            ) : null}

            {isWidgetEnabled(DASHBOARD_WIDGET_IDS.REVENUE_METRICS) && stats?.revenueMetrics ? (
              <StatCard
                title="Closed Won Revenue"
                value={formatCompactCurrency(stats.revenueMetrics.wonDealValue)}
                subtitle={`${stats.revenueMetrics.wonDealCount} deals · pipeline ${formatCompactCurrency(stats.revenueMetrics.openPipelineValue)}`}
                badgeText={`${stats.leadsFunnel?.overallConversionRate ?? 0}% conv`}
                badgeVariant="success"
                icon={<DollarSign className="h-4 w-4" />}
                tone="info"
                sparkline={stats.revenueMetrics.sparkline}
              />
            ) : isWidgetEnabled(DASHBOARD_WIDGET_IDS.TASK_COMPLETION) && stats?.taskCompletion ? (
              <StatCard
                title="Task Completion"
                value={`${stats.taskCompletion.completionRate}%`}
                subtitle={`${stats.taskCompletion.completedTasks} / ${stats.taskCompletion.totalTasks} tasks complete`}
                badgeVariant="success"
                icon={<CheckCircle2 className="h-4 w-4" />}
                tone="info"
                sparkline={stats.taskCompletion.sparkline}
              />
            ) : null}
          </div>

          <div className="grid gap-5 lg:grid-cols-2">
            {orderedDetailPanels.map((pref) => {
              switch (pref.id) {
                case DASHBOARD_WIDGET_IDS.LEADS_FUNNEL:
                  return stats?.leadsFunnel ? (
                    <LeadsFunnelChartCard key={pref.id} data={stats.leadsFunnel} />
                  ) : null;
                case DASHBOARD_WIDGET_IDS.REVENUE_METRICS:
                  return stats?.revenueMetrics ? (
                    <RevenueMetricsCard key={pref.id} data={stats.revenueMetrics} />
                  ) : null;
                case DASHBOARD_WIDGET_IDS.ATTENDANCE_STATS:
                  return (
                    <AttendanceTrendCard key={pref.id} data={stats?.attendanceStats ?? null} />
                  );
                case DASHBOARD_WIDGET_IDS.LEAVE_SUMMARY:
                  return <LeaveSummaryPieCard key={pref.id} data={stats?.leaveSummary ?? null} />;
                case DASHBOARD_WIDGET_IDS.TASK_COMPLETION:
                  return <TaskCompletionCard key={pref.id} data={stats?.taskCompletion ?? null} />;
                case DASHBOARD_WIDGET_IDS.ACTIVITY_FEED:
                  return <ActivityFeed key={pref.id} items={stats?.activityFeed ?? []} />;
                default:
                  return null;
              }
            })}
          </div>
        </>
      )}

      <div className="grid gap-5 md:grid-cols-2">
        <Card className="p-4 sm:p-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 font-heading text-base font-bold tracking-tight text-secondary">
              <span className="flex h-7 w-7 items-center justify-center rounded-md border border-outline bg-neutral-50 text-primary">
                <Activity className="h-3.5 w-3.5" />
              </span>
              <span>Service Health</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Live API, database &amp; Redis status
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-2.5 text-xs">
            <div className="flex flex-1 basis-[140px] items-center justify-between gap-2 rounded-md border border-outline bg-neutral-50 px-3 py-2">
              <span className="font-medium text-on-surface-muted">API</span>
              <Badge variant={health?.status === 'ok' ? 'success' : 'warning'}>
                {health?.status ?? 'Checking'}
              </Badge>
            </div>
            <div className="flex flex-1 basis-[160px] items-center justify-between gap-2 rounded-md border border-outline bg-neutral-50 px-3 py-2">
              <span className="font-medium text-on-surface-muted">PostgreSQL</span>
              <Badge variant={health?.services.database === 'connected' ? 'success' : 'default'}>
                {health?.services.database ?? 'unknown'}
              </Badge>
            </div>
            <div className="flex flex-1 basis-[140px] items-center justify-between gap-2 rounded-md border border-outline bg-neutral-50 px-3 py-2">
              <span className="font-medium text-on-surface-muted">Redis</span>
              <Badge variant={health?.services.redis === 'connected' ? 'success' : 'default'}>
                {health?.services.redis ?? 'unknown'}
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="p-4 sm:p-5">
          <CardHeader>
            <CardTitle className="font-heading text-base font-bold tracking-tight text-secondary">
              Your Workspaces
            </CardTitle>
            <CardDescription className="text-xs">Switch tenant workspace context</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-2">
            {workspaces && workspaces.length > 0 ? (
              workspaces.map((ws) => (
                <button
                  key={ws.id}
                  type="button"
                  onClick={() => {
                    setActiveWorkspaceId(ws.id);
                  }}
                  className={cn(
                    'flex items-center gap-2 rounded-md border px-3 py-2 text-xs transition-colors',
                    ws.id === activeWorkspace?.id
                      ? 'border-primary bg-primary/8 font-medium text-secondary ring-1 ring-primary/15'
                      : 'border-outline bg-neutral-50 text-on-surface-muted hover:text-secondary',
                  )}
                >
                  <span className="font-medium text-secondary">{ws.name}</span>
                  <Badge variant={ws.id === activeWorkspace?.id ? 'info' : 'default'}>
                    {ws.plan}
                  </Badge>
                </button>
              ))
            ) : (
              <p className="text-xs text-text-muted">No workspaces loaded.</p>
            )}
          </CardContent>
        </Card>
      </div>

      <WidgetConfigModal
        open={widgetConfigOpen}
        onClose={() => {
          setWidgetConfigOpen(false);
        }}
        widgets={resolvedWidgets}
        isSaving={updateWidgets.isPending}
        onSave={async (nextWidgets) => {
          await updateWidgets.mutateAsync(nextWidgets);
        }}
      />
    </div>
  );
}
