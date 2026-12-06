import {
  ATTENDANCE_STATUSES,
  DASHBOARD_CACHE_TTL_SECONDS,
  DASHBOARD_SCOPES,
  DASHBOARD_WIDGET_IDS,
  DEFAULT_DASHBOARD_WIDGETS,
  LEAVE_REQUEST_STATUSES,
  PERMISSIONS,
  REVIEW_SUBMISSION_STATUSES,
  type DashboardStatsResponseDto,
} from '../shared/index.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestError, ForbiddenError } from '../utils/errors.js';

const { prismaMock, redisClientMock } = vi.hoisted(() => ({
  prismaMock: {
    workspace: {
      findFirst: vi.fn(),
      update: vi.fn(),
    },
    member: {
      findMany: vi.fn(),
    },
    team: {
      count: vi.fn(),
    },
    teamMember: {
      findMany: vi.fn(),
    },
    workspaceInvite: {
      count: vi.fn(),
    },
    attendance: {
      findMany: vi.fn(),
    },
    message: {
      findMany: vi.fn(),
    },
    leaveRequest: {
      findMany: vi.fn(),
    },
    leaveBalance: {
      findMany: vi.fn(),
    },
    page: {
      findMany: vi.fn(),
    },
    pipelineStage: {
      findMany: vi.fn(),
    },
    lead: {
      findMany: vi.fn(),
    },
    leadActivity: {
      findMany: vi.fn(),
    },
    checklistItem: {
      findMany: vi.fn(),
    },
    review: {
      findMany: vi.fn(),
    },
  },
  redisClientMock: {
    status: 'ready',
    connect: vi.fn().mockResolvedValue(undefined),
    get: vi.fn(),
    set: vi.fn().mockResolvedValue('OK'),
    keys: vi.fn().mockResolvedValue([]),
    del: vi.fn().mockResolvedValue(0),
  },
}));

vi.mock('../lib/prisma.js', () => ({
  prisma: prismaMock,
  createTenantPrisma: vi.fn(),
  pingDatabase: vi.fn(),
}));

vi.mock('../lib/redis.js', () => ({
  getRedisClient: () => redisClientMock,
  pingRedis: vi.fn(),
  closeRedis: vi.fn(),
}));

import {
  getDashboardStats,
  getDashboardWidgets,
  resolveDashboardDateWindow,
  resolveDashboardScopeAccess,
  updateDashboardWidgets,
} from './dashboard.service.js';

describe('dashboard.service', () => {
  const workspaceId = '550e8400-e29b-41d4-a716-446655440000';
  const memberId = '550e8400-e29b-41d4-a716-446655440010';
  const memberTwoId = '550e8400-e29b-41d4-a716-446655440011';

  beforeEach(() => {
    vi.clearAllMocks();
    redisClientMock.get.mockResolvedValue(null);
    redisClientMock.set.mockResolvedValue('OK');
    redisClientMock.keys.mockResolvedValue([]);
  });

  it('resolves role-based default scope and blocks privilege escalation', () => {
    expect(resolveDashboardScopeAccess([PERMISSIONS.DASHBOARD_ALL]).effectiveScope).toBe(
      DASHBOARD_SCOPES.ALL,
    );
    expect(
      resolveDashboardScopeAccess([PERMISSIONS.DASHBOARD_TEAM, PERMISSIONS.DASHBOARD_SELF]),
    ).toEqual({
      effectiveScope: DASHBOARD_SCOPES.TEAM,
      availableScopes: [DASHBOARD_SCOPES.TEAM, DASHBOARD_SCOPES.SELF],
    });
    expect(resolveDashboardScopeAccess([PERMISSIONS.DASHBOARD_SELF]).effectiveScope).toBe(
      DASHBOARD_SCOPES.SELF,
    );

    expect(() =>
      resolveDashboardScopeAccess([PERMISSIONS.DASHBOARD_TEAM], DASHBOARD_SCOPES.ALL),
    ).toThrow(ForbiddenError);

    expect(() =>
      resolveDashboardDateWindow({ startDate: '2026-12-10', endDate: '2026-12-01' }),
    ).toThrow(BadRequestError);
    expect(() =>
      resolveDashboardDateWindow({ startDate: '2025-01-01', endDate: '2026-12-01' }),
    ).toThrow(BadRequestError);
  });

  it('returns cached payload on Redis hit without querying Prisma', async () => {
    const cachedPayload: DashboardStatsResponseDto = {
      scope: DASHBOARD_SCOPES.ALL,
      availableScopes: [DASHBOARD_SCOPES.ALL, DASHBOARD_SCOPES.TEAM, DASHBOARD_SCOPES.SELF],
      startDate: '2026-11-05',
      endDate: '2026-12-04',
      cached: false,
      generatedAt: '2026-12-04T12:00:00.000Z',
      teamOverview: null,
      leaveSummary: null,
      attendanceStats: null,
      leadsFunnel: null,
      revenueMetrics: null,
      taskCompletion: null,
      activityFeed: [],
    };
    redisClientMock.get.mockResolvedValue(JSON.stringify(cachedPayload));

    const result = await getDashboardStats(workspaceId, memberId, [PERMISSIONS.DASHBOARD_ALL], {
      startDate: '2026-11-05',
      endDate: '2026-12-04',
    });

    expect(result.cached).toBe(true);
    expect(result.scope).toBe(DASHBOARD_SCOPES.ALL);
    expect(prismaMock.member.findMany).not.toHaveBeenCalled();
  });

  it('aggregates live metrics across all modules and stores Redis cache with 5 minute TTL', async () => {
    const todayIso = new Date().toISOString().slice(0, 10);
    const now = new Date();

    prismaMock.member.findMany.mockResolvedValue([
      { id: memberId, createdAt: now },
      { id: memberTwoId, createdAt: now },
    ]);
    prismaMock.team.count.mockResolvedValue(3);
    prismaMock.workspaceInvite.count.mockResolvedValue(1);
    prismaMock.attendance.findMany.mockResolvedValue([
      {
        memberId,
        date: todayIso,
        status: ATTENDANCE_STATUSES.PRESENT,
        totalMinutes: 480,
      },
    ]);
    prismaMock.message.findMany.mockResolvedValue([
      {
        id: 'msg-1',
        channelId: 'ch-1',
        authorId: memberId,
        content: 'Shipped release v1.0',
        createdAt: now,
        channel: { name: 'general' },
        author: { user: { firstName: 'Alice', lastName: 'Admin', email: 'alice@example.com' } },
      },
    ]);
    prismaMock.leaveRequest.findMany.mockImplementation(
      (args?: { where?: { status?: string } }) => {
        if (args?.where?.status === LEAVE_REQUEST_STATUSES.APPROVED) {
          return Promise.resolve([]);
        }
        return Promise.resolve([
          {
            id: 'lv-1',
            memberId,
            status: LEAVE_REQUEST_STATUSES.PENDING,
            startDate: todayIso,
            endDate: todayIso,
            createdAt: now,
            leaveType: { name: 'Annual Leave' },
            member: { user: { firstName: 'Bob', lastName: 'Member', email: 'bob@example.com' } },
          },
        ]);
      },
    );
    prismaMock.leaveBalance.findMany.mockResolvedValue([{ allocated: 18, used: 3, pending: 2 }]);
    prismaMock.page.findMany.mockResolvedValue([]);
    prismaMock.pipelineStage.findMany.mockResolvedValue([
      { id: 'st-new', name: 'New', color: '#6366f1', isWon: false, isLost: false },
      { id: 'st-won', name: 'Won', color: '#10b981', isWon: true, isLost: false },
    ]);
    prismaMock.lead.findMany.mockResolvedValue([
      {
        id: 'lead-1',
        stageId: 'st-new',
        estimatedValue: 5000,
        wonAt: null,
        lostAt: null,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'lead-2',
        stageId: 'st-won',
        estimatedValue: 12000,
        wonAt: now,
        lostAt: null,
        createdAt: now,
        updatedAt: now,
      },
    ]);
    prismaMock.leadActivity.findMany.mockResolvedValue([]);
    prismaMock.checklistItem.findMany.mockResolvedValue([
      { isCompleted: true, completedAt: now },
      { isCompleted: false, completedAt: null },
    ]);
    prismaMock.review.findMany.mockResolvedValue([
      {
        id: 'rev-1',
        reviewType: 'self',
        status: REVIEW_SUBMISSION_STATUSES.SUBMITTED,
        submittedAt: now,
        cycle: { name: 'Q4 Review' },
        reviewee: { user: { firstName: 'Bob', lastName: 'Member', email: 'bob@example.com' } },
      },
    ]);

    const result = await getDashboardStats(
      workspaceId,
      memberId,
      [PERMISSIONS.DASHBOARD_ALL, PERMISSIONS.LEADS_READ, PERMISSIONS.CHAT_READ],
      { startDate: todayIso, endDate: todayIso },
    );

    expect(result.cached).toBe(false);
    expect(result.teamOverview?.totalMembers).toBe(2);
    expect(result.teamOverview?.activeInPeriod).toBe(1);
    expect(result.teamOverview?.inactiveInPeriod).toBe(1);
    expect(result.teamOverview?.teamCount).toBe(3);
    expect(result.leaveSummary?.pendingCount).toBe(1);
    expect(result.leaveSummary?.remainingDaysTotal).toBe(13);
    expect(result.attendanceStats?.presentCount).toBe(1);
    expect(result.attendanceStats?.absentCount).toBe(1);
    expect(result.leadsFunnel?.totalLeads).toBe(2);
    expect(result.leadsFunnel?.overallConversionRate).toBe(50);
    expect(result.revenueMetrics?.wonDealValue).toBe(12000);
    expect(result.revenueMetrics?.openPipelineValue).toBe(5000);
    expect(result.taskCompletion?.totalTasks).toBe(3);
    expect(result.taskCompletion?.completedTasks).toBe(2);
    expect(result.taskCompletion?.completionRate).toBe(66.7);
    expect(result.activityFeed.length).toBeGreaterThanOrEqual(2);

    const setCall = redisClientMock.set.mock.calls[0] as
      [string, string, string, number] | undefined;
    expect(setCall?.[0]).toContain(`tf:${workspaceId}:dashboard:stats:all:org:`);
    expect(setCall?.[2]).toBe('EX');
    expect(setCall?.[3]).toBe(DASHBOARD_CACHE_TTL_SECONDS);
  });

  it('merges default widgets and invalidates workspace dashboard cache on update', async () => {
    prismaMock.workspace.findFirst.mockResolvedValue({
      id: workspaceId,
      dashboardConfig: null,
      updatedAt: new Date('2026-12-04T10:00:00.000Z'),
    });

    const initialConfig = await getDashboardWidgets(workspaceId);
    expect(initialConfig.widgets).toHaveLength(DEFAULT_DASHBOARD_WIDGETS.length);
    expect(initialConfig.widgets[0]?.enabled).toBe(true);

    const updatedPreferences = [
      { id: DASHBOARD_WIDGET_IDS.TEAM_OVERVIEW, enabled: false, position: 0 },
      { id: DASHBOARD_WIDGET_IDS.REVENUE_METRICS, enabled: true, position: 1 },
    ];
    prismaMock.workspace.update.mockResolvedValue({
      dashboardConfig: { widgets: updatedPreferences },
      updatedAt: new Date('2026-12-04T12:00:00.000Z'),
    });
    redisClientMock.keys.mockResolvedValue([`tf:${workspaceId}:dashboard:stats:all:org`]);

    const saved = await updateDashboardWidgets(workspaceId, { widgets: updatedPreferences });
    expect(saved.widgets.find((w) => w.id === DASHBOARD_WIDGET_IDS.TEAM_OVERVIEW)?.enabled).toBe(
      false,
    );
    expect(redisClientMock.keys).toHaveBeenCalledWith(`tf:${workspaceId}:dashboard:stats:*`);
    expect(redisClientMock.del).toHaveBeenCalledWith(`tf:${workspaceId}:dashboard:stats:all:org`);
  });
});
