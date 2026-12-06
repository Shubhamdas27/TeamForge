import { useState } from 'react';
import {
  Award,
  CalendarDays,
  CheckSquare,
  ClipboardCheck,
  Clock,
  Plus,
  Settings2,
  Umbrella,
  Wallet,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { LEAVE_REQUEST_STATUSES, PERMISSIONS } from '../../shared';
import {
  AttendancePanel,
  HolidayCalendarView,
  LeaveApprovalsPanel,
  LeaveBalanceCards,
  LeaveRequestModal,
  LeaveTypesSettingsPanel,
  OnboardingPanel,
  PayrollPanel,
  ReviewsPanel,
  formatLeaveDaysLabel,
  getLeaveStatusBadgeVariant,
} from '../../components/hr';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Skeleton,
} from '@/components/ui';
import {
  useAttendanceSummaryQuery,
  useCancelLeaveRequestMutation,
  useHolidaysQuery,
  useLeaveBalancesQuery,
  useLeaveRequestsQuery,
  useLeaveTypesQuery,
} from '../../hooks/use-hr';
import {
  useCycle360SummaryQuery,
  useMyPayrollQuery,
  useOnboardingChecklistsQuery,
  useOnboardingTemplatesQuery,
  useReviewCyclesQuery,
  useReviewsQuery,
  useWorkspacePayrollsQuery,
} from '../../hooks/use-hr-suite';
import { useCurrentMemberQuery, useMembersQuery } from '../../hooks/use-members';
import { hasPermission } from '../../hooks/use-workspace-api';
import { cn } from '../../utils/cn';

export type HrTab =
  | 'leave'
  | 'approvals'
  | 'holidays'
  | 'attendance'
  | 'payroll'
  | 'reviews'
  | 'onboarding'
  | 'policies';

export interface HrPageProps {
  initialTab?: HrTab;
}

export function HrPage({ initialTab = 'leave' }: HrPageProps) {
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [attendanceScope, setAttendanceScope] = useState<'self' | 'team' | 'all'>('self');
  const [selectedCycleId, setSelectedCycleId] = useState<string | null>(null);
  const [summaryRevieweeId, setSummaryRevieweeId] = useState('');

  const { data: currentMember } = useCurrentMemberQuery();
  const currentMemberId = currentMember?.member.id ?? null;
  const permissions = currentMember?.permissions;

  const canApprove = hasPermission(permissions, PERMISSIONS.HR_APPROVE_LEAVE);
  const canViewTeam =
    canApprove ||
    hasPermission(permissions, PERMISSIONS.HR_READ_TEAM) ||
    hasPermission(permissions, PERMISSIONS.HR_READ_ALL);
  const canViewAll =
    hasPermission(permissions, PERMISSIONS.HR_READ_ALL) ||
    hasPermission(permissions, PERMISSIONS.HR_MANAGE);
  const canManageHr = hasPermission(permissions, PERMISSIONS.HR_MANAGE);

  const currentYear = new Date().getUTCFullYear();
  const todayIso = new Date().toISOString().slice(0, 10);

  const { data: leaveTypes = [] } = useLeaveTypesQuery();
  const { data: balances = [], isLoading: isBalancesLoading } = useLeaveBalancesQuery(currentYear);
  const { data: myRequests = [], isLoading: isMyRequestsLoading } = useLeaveRequestsQuery({
    scope: 'self',
  });
  const { data: teamRequests = [], isLoading: isTeamRequestsLoading } = useLeaveRequestsQuery({
    scope: canViewAll ? 'all' : 'team',
  });
  const { data: holidays = [], isLoading: isHolidaysLoading } = useHolidaysQuery();
  const { data: attendanceSummary, isLoading: isAttendanceLoading } = useAttendanceSummaryQuery({
    scope: attendanceScope,
  });

  const { data: membersData } = useMembersQuery('', 1, 100);
  const workspaceMembers = membersData?.items ?? [];

  const { data: myPayroll, isLoading: isMyPayrollLoading } = useMyPayrollQuery();
  const { data: workspacePayrolls = [] } = useWorkspacePayrollsQuery(canManageHr);

  const { data: reviewCycles = [], isLoading: isCyclesLoading } = useReviewCyclesQuery();
  const effectiveCycleId = selectedCycleId ?? reviewCycles[0]?.id ?? null;
  const effectiveRevieweeId = summaryRevieweeId || (currentMemberId ?? '');
  const { data: myAssignedReviews = [] } = useReviewsQuery({ role: 'reviewer' });
  const { data: summary360, isLoading: isSummaryLoading } = useCycle360SummaryQuery(
    effectiveCycleId,
    effectiveRevieweeId || null,
  );

  const { data: onboardingChecklists = [], isLoading: isChecklistsLoading } =
    useOnboardingChecklistsQuery(canViewAll ? 'all' : canViewTeam ? 'team' : 'self');
  const { data: onboardingTemplates = [] } = useOnboardingTemplatesQuery(canManageHr);

  const cancelRequest = useCancelLeaveRequestMutation();

  const upcomingHolidays = holidays.filter((h) => h.date >= todayIso).slice(0, 5);
  const pendingApprovalsCount = teamRequests.filter(
    (r) => r.status === LEAVE_REQUEST_STATUSES.PENDING,
  ).length;

  const tabs: Array<{
    id: HrTab;
    label: string;
    to: string;
    icon: typeof Umbrella;
    visible: boolean;
    badge?: number;
  }> = [
    { id: 'leave', label: 'Leave Dashboard', to: '/hr', icon: Umbrella, visible: true },
    {
      id: 'approvals',
      label: 'Approvals',
      to: '/hr/approvals',
      icon: CheckSquare,
      visible: canViewTeam,
      badge: pendingApprovalsCount,
    },
    {
      id: 'holidays',
      label: 'Holiday Calendar',
      to: '/hr/holidays',
      icon: CalendarDays,
      visible: true,
    },
    { id: 'attendance', label: 'Attendance', to: '/hr/attendance', icon: Clock, visible: true },
    { id: 'payroll', label: 'Payroll', to: '/hr/payroll', icon: Wallet, visible: true },
    { id: 'reviews', label: 'Reviews', to: '/hr/reviews', icon: Award, visible: true },
    {
      id: 'onboarding',
      label: 'Onboarding',
      to: '/hr/onboarding',
      icon: ClipboardCheck,
      visible: true,
    },
    {
      id: 'policies',
      label: 'Policies',
      to: '/hr/policies',
      icon: Settings2,
      visible: canManageHr,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-text-primary">HR Portal</h1>
          <p className="text-sm text-text-secondary">
            Manage time off, approvals, company holidays, and daily attendance.
          </p>
        </div>

        <Button
          size="sm"
          onClick={() => {
            setRequestModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          <span>Request Leave</span>
        </Button>
      </div>

      <nav aria-label="HR sections" className="flex flex-wrap gap-1.5 border-b border-border pb-3">
        {tabs
          .filter((tab) => tab.visible)
          .map((tab) => {
            const Icon = tab.icon;
            const active = initialTab === tab.id;
            return (
              <Link
                key={tab.id}
                to={tab.to}
                className={cn(
                  'inline-flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                  active
                    ? 'bg-accent-muted text-text-primary'
                    : 'text-text-secondary hover:bg-bg-tertiary hover:text-text-primary',
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
                {tab.badge && tab.badge > 0 ? (
                  <span className="rounded-full bg-warning px-1.5 py-0.5 text-[10px] font-semibold leading-none text-white">
                    {tab.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
      </nav>

      {initialTab === 'leave' ? (
        <div className="space-y-6">
          <LeaveBalanceCards balances={balances} isLoading={isBalancesLoading} />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader className="mb-3 flex-row items-center justify-between">
                <CardTitle className="text-sm">My Leave Requests</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                {isMyRequestsLoading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-14 w-full" />
                    <Skeleton className="h-14 w-full" />
                  </div>
                ) : myRequests.length === 0 ? (
                  <p className="py-8 text-center text-xs text-text-muted">
                    You have not submitted any leave requests yet.
                  </p>
                ) : (
                  myRequests.map((req) => {
                    const canCancel =
                      req.status === LEAVE_REQUEST_STATUSES.PENDING ||
                      (req.status === LEAVE_REQUEST_STATUSES.APPROVED && req.startDate > todayIso);

                    return (
                      <div
                        key={req.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-bg-tertiary px-3 py-2.5 text-xs"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-text-primary">
                              {req.leaveType.name}
                            </span>
                            <Badge variant={getLeaveStatusBadgeVariant(req.status)}>
                              {req.status}
                            </Badge>
                          </div>
                          <div className="text-text-secondary">
                            {req.startDate === req.endDate
                              ? req.startDate
                              : `${req.startDate} to ${req.endDate}`}{' '}
                            • {formatLeaveDaysLabel(req.days)}
                          </div>
                          {req.reviewComment ? (
                            <p className="text-[11px] text-text-muted">Note: {req.reviewComment}</p>
                          ) : null}
                        </div>

                        {canCancel ? (
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={cancelRequest.isPending}
                            onClick={() => {
                              cancelRequest.mutate(req.id);
                            }}
                          >
                            Cancel
                          </Button>
                        ) : null}
                      </div>
                    );
                  })
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="mb-3 flex-row items-center justify-between">
                <CardTitle className="text-sm">Upcoming Holidays</CardTitle>
                <Link to="/hr/holidays" className="text-xs text-accent hover:underline">
                  Full calendar
                </Link>
              </CardHeader>
              <CardContent className="space-y-2">
                {upcomingHolidays.length === 0 ? (
                  <p className="py-6 text-center text-xs text-text-muted">
                    No upcoming holidays scheduled.
                  </p>
                ) : (
                  upcomingHolidays.map((h) => (
                    <div
                      key={h.id}
                      className="flex items-center justify-between rounded-md border border-border bg-bg-tertiary px-3 py-2 text-xs"
                    >
                      <span className="font-medium text-text-primary">{h.name}</span>
                      <span className="text-text-muted">{h.date}</span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}

      {initialTab === 'approvals' ? (
        <LeaveApprovalsPanel
          requests={teamRequests}
          isLoading={isTeamRequestsLoading}
          currentMemberId={currentMemberId}
          canApprove={canApprove}
          canManageHr={canManageHr}
        />
      ) : null}

      {initialTab === 'holidays' ? (
        <HolidayCalendarView
          holidays={holidays}
          isLoading={isHolidaysLoading}
          canManageHr={canManageHr}
        />
      ) : null}

      {initialTab === 'attendance' ? (
        <AttendancePanel
          summary={attendanceSummary}
          isLoading={isAttendanceLoading}
          canViewTeamOrAll={canViewTeam}
          canViewAll={canViewAll}
          scope={attendanceScope}
          onScopeChange={setAttendanceScope}
        />
      ) : null}

      {initialTab === 'policies' && canManageHr ? (
        <LeaveTypesSettingsPanel leaveTypes={leaveTypes} />
      ) : null}

      {initialTab === 'payroll' ? (
        <PayrollPanel
          myPayroll={myPayroll}
          isMyPayrollLoading={isMyPayrollLoading}
          workspacePayrolls={workspacePayrolls}
          workspaceMembers={workspaceMembers}
          canManageHr={canManageHr}
        />
      ) : null}

      {initialTab === 'reviews' ? (
        <ReviewsPanel
          cycles={reviewCycles}
          isCyclesLoading={isCyclesLoading}
          selectedCycleId={effectiveCycleId}
          onSelectCycle={setSelectedCycleId}
          myAssignedReviews={myAssignedReviews}
          summary360={summary360}
          isSummaryLoading={isSummaryLoading}
          summaryRevieweeId={effectiveRevieweeId}
          onSelectSummaryReviewee={setSummaryRevieweeId}
          members={workspaceMembers}
          canManageHr={canManageHr}
          canViewTeamOrAll={canViewTeam}
        />
      ) : null}

      {initialTab === 'onboarding' ? (
        <OnboardingPanel
          checklists={onboardingChecklists}
          isChecklistsLoading={isChecklistsLoading}
          templates={onboardingTemplates}
          members={workspaceMembers}
          currentMemberId={currentMemberId}
          canManageHr={canManageHr}
        />
      ) : null}

      <LeaveRequestModal
        open={requestModalOpen}
        onClose={() => {
          setRequestModalOpen(false);
        }}
        leaveTypes={leaveTypes}
        balances={balances}
        holidays={holidays}
      />
    </div>
  );
}
