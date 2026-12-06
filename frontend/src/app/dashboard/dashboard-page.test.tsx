import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DASHBOARD_SCOPES,
  DEFAULT_DASHBOARD_WIDGETS,
  PERMISSIONS,
  type DashboardStatsResponseDto,
} from '../../shared';

class ResizeObserverStub {
  observe = vi.fn();
  unobserve = vi.fn();
  disconnect = vi.fn();
}

vi.stubGlobal('ResizeObserver', ResizeObserverStub);

const mockPermissionsState = {
  permissions: [PERMISSIONS.DASHBOARD_ALL, PERMISSIONS.LEADS_READ] as readonly string[],
};

const mockStatsState: { stats: DashboardStatsResponseDto } = {
  stats: {
    scope: DASHBOARD_SCOPES.ALL,
    availableScopes: [DASHBOARD_SCOPES.ALL, DASHBOARD_SCOPES.TEAM, DASHBOARD_SCOPES.SELF],
    startDate: '2026-11-05',
    endDate: '2026-12-04',
    cached: true,
    generatedAt: '2026-12-04T12:00:00.000Z',
    teamOverview: {
      totalMembers: 10,
      activeInPeriod: 8,
      inactiveInPeriod: 2,
      teamCount: 3,
      invitedPending: 1,
      sparkline: [{ date: '12-04', value: 8 }],
    },
    leaveSummary: {
      pendingCount: 2,
      approvedUpcomingCount: 1,
      rejectedCount: 0,
      allocatedDaysTotal: 180,
      usedDaysTotal: 12,
      remainingDaysTotal: 168,
      byStatus: [{ status: 'pending', label: 'Pending', count: 2 }],
      sparkline: [{ date: '12-04', value: 2 }],
    },
    attendanceStats: {
      snapshotDate: '2026-12-04',
      totalTargetMembers: 10,
      presentCount: 7,
      lateCount: 1,
      halfDayCount: 0,
      onLeaveCount: 1,
      absentCount: 1,
      averageMinutesWorked: 465,
      trend: [{ date: '12-04', present: 7, late: 1, absent: 2 }],
      sparkline: [{ date: '12-04', value: 8 }],
    },
    leadsFunnel: {
      totalLeads: 5,
      openLeads: 3,
      wonLeads: 2,
      lostLeads: 0,
      overallConversionRate: 40,
      stages: [
        {
          stageId: 'st-1',
          stageName: 'New',
          color: '#6366f1',
          count: 3,
          totalValue: 9000,
          conversionPercent: 60,
        },
        {
          stageId: 'st-2',
          stageName: 'Won',
          color: '#22c55e',
          count: 2,
          totalValue: 15000,
          conversionPercent: 40,
        },
      ],
      sparkline: [{ date: '12-04', value: 5 }],
    },
    revenueMetrics: {
      wonDealCount: 2,
      wonDealValue: 15000,
      openPipelineValue: 9000,
      averageDealValue: 7500,
      monthlySeries: [{ period: '2026-12', wonValue: 15000, pipelineValue: 9000 }],
      sparkline: [{ date: '12-04', value: 2 }],
    },
    taskCompletion: {
      checklistItemsTotal: 4,
      checklistItemsCompleted: 3,
      reviewsTotal: 2,
      reviewsSubmitted: 1,
      totalTasks: 6,
      completedTasks: 4,
      completionRate: 66.7,
      breakdown: [{ category: 'Onboarding Tasks', completed: 3, pending: 1, ratePercent: 75 }],
      sparkline: [{ date: '12-04', value: 4 }],
    },
    activityFeed: [],
  },
};

vi.mock('@clerk/react', () => ({
  useAuth: () => ({
    getToken: vi.fn().mockResolvedValue('tok'),
    isSignedIn: true,
  }),
}));

vi.mock('../../hooks', () => ({
  useHealthQuery: () => ({
    data: {
      status: 'ok',
      timestamp: '2026-12-04T12:00:00.000Z',
      services: { database: 'connected', redis: 'connected' },
    },
  }),
  useWorkspacesQuery: () => ({
    data: [
      {
        id: 'ws-1',
        name: 'Acme Inc',
        slug: 'acme-inc',
        logoUrl: null,
        timezone: 'UTC',
        plan: 'pro',
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-01T00:00:00.000Z',
      },
    ],
  }),
  useCurrentMemberQuery: () => ({
    data: {
      member: { id: 'mem-1' },
      permissions: mockPermissionsState.permissions,
    },
  }),
  useDashboardStatsQuery: () => ({
    data: mockStatsState.stats,
    isLoading: false,
    isFetching: false,
    refetch: vi.fn(),
  }),
  useDashboardWidgetsQuery: () => ({
    data: {
      updatedAt: null,
      widgets: DEFAULT_DASHBOARD_WIDGETS.map((meta) => ({
        id: meta.id,
        enabled: meta.defaultEnabled,
        position: meta.defaultPosition,
      })),
    },
  }),
  useUpdateDashboardWidgetsMutation: () => ({
    isPending: false,
    mutateAsync: vi.fn().mockResolvedValue({ updatedAt: null, widgets: [] }),
  }),
}));

import { DashboardPage } from './dashboard-page';

beforeEach(() => {
  mockPermissionsState.permissions = [PERMISSIONS.DASHBOARD_ALL, PERMISSIONS.LEADS_READ];
  mockStatsState.stats.scope = DASHBOARD_SCOPES.ALL;
  mockStatsState.stats.availableScopes = [
    DASHBOARD_SCOPES.ALL,
    DASHBOARD_SCOPES.TEAM,
    DASHBOARD_SCOPES.SELF,
  ];
});

afterEach(() => {
  cleanup();
});

describe('DashboardPage', () => {
  it('renders Admin Analytics Dashboard with widget configuration and cached indicator for admins', () => {
    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('Admin Analytics Dashboard')).toBeTruthy();
    expect(screen.getByRole('button', { name: /Configure Widgets/i })).toBeTruthy();
    expect(screen.getByText('Cached 5m')).toBeTruthy();
    expect(screen.getByText('Leads Pipeline Funnel')).toBeTruthy();
  });

  it('renders Personal Workspace Dashboard and hides widget configuration for standard members', () => {
    mockPermissionsState.permissions = [PERMISSIONS.DASHBOARD_SELF];
    mockStatsState.stats.scope = DASHBOARD_SCOPES.SELF;
    mockStatsState.stats.availableScopes = [DASHBOARD_SCOPES.SELF];

    render(
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>,
    );

    expect(screen.getByText('Personal Workspace Dashboard')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Configure Widgets/i })).toBeNull();
  });
});
