import type { DashboardScope, DashboardWidgetId } from '../constants/dashboard.js';

export interface DashboardWidgetPreferenceDto {
  id: DashboardWidgetId;
  enabled: boolean;
  position: number;
}

export interface DashboardWidgetsConfigDto {
  updatedAt: string | null;
  widgets: DashboardWidgetPreferenceDto[];
}

export interface DashboardSparklinePointDto {
  date: string;
  value: number;
}

export interface DashboardTeamOverviewDto {
  totalMembers: number;
  activeInPeriod: number;
  inactiveInPeriod: number;
  teamCount: number;
  invitedPending: number;
  sparkline: DashboardSparklinePointDto[];
}

export interface DashboardLeaveStatusCountDto {
  status: string;
  label: string;
  count: number;
}

export interface DashboardLeaveSummaryDto {
  pendingCount: number;
  approvedUpcomingCount: number;
  rejectedCount: number;
  allocatedDaysTotal: number;
  usedDaysTotal: number;
  remainingDaysTotal: number;
  byStatus: DashboardLeaveStatusCountDto[];
  sparkline: DashboardSparklinePointDto[];
}

export interface DashboardAttendanceTrendPointDto {
  date: string;
  present: number;
  late: number;
  absent: number;
}

export interface DashboardAttendanceStatsDto {
  snapshotDate: string;
  totalTargetMembers: number;
  presentCount: number;
  lateCount: number;
  halfDayCount: number;
  onLeaveCount: number;
  absentCount: number;
  averageMinutesWorked: number;
  trend: DashboardAttendanceTrendPointDto[];
  sparkline: DashboardSparklinePointDto[];
}

export interface DashboardFunnelStageItemDto {
  stageId: string;
  stageName: string;
  color: string;
  count: number;
  totalValue: number;
  conversionPercent: number;
}

export interface DashboardLeadsFunnelDto {
  totalLeads: number;
  openLeads: number;
  wonLeads: number;
  lostLeads: number;
  overallConversionRate: number;
  stages: DashboardFunnelStageItemDto[];
  sparkline: DashboardSparklinePointDto[];
}

export interface DashboardRevenueSeriesPointDto {
  period: string;
  wonValue: number;
  pipelineValue: number;
}

export interface DashboardRevenueMetricsDto {
  wonDealCount: number;
  wonDealValue: number;
  openPipelineValue: number;
  averageDealValue: number;
  monthlySeries: DashboardRevenueSeriesPointDto[];
  sparkline: DashboardSparklinePointDto[];
}

export interface DashboardTaskCategoryBreakdownDto {
  category: string;
  completed: number;
  pending: number;
  ratePercent: number;
}

export interface DashboardTaskCompletionDto {
  checklistItemsTotal: number;
  checklistItemsCompleted: number;
  reviewsTotal: number;
  reviewsSubmitted: number;
  totalTasks: number;
  completedTasks: number;
  completionRate: number;
  breakdown: DashboardTaskCategoryBreakdownDto[];
  sparkline: DashboardSparklinePointDto[];
}

export type DashboardActivitySource = 'message' | 'leave' | 'lead' | 'kb' | 'review';

export interface DashboardActivityItemDto {
  id: string;
  source: DashboardActivitySource;
  title: string;
  subtitle: string;
  actorName: string;
  timestamp: string;
  href: string;
}

export interface DashboardStatsResponseDto {
  scope: DashboardScope;
  availableScopes: DashboardScope[];
  startDate: string;
  endDate: string;
  cached: boolean;
  generatedAt: string;
  teamOverview: DashboardTeamOverviewDto | null;
  leaveSummary: DashboardLeaveSummaryDto | null;
  attendanceStats: DashboardAttendanceStatsDto | null;
  leadsFunnel: DashboardLeadsFunnelDto | null;
  revenueMetrics: DashboardRevenueMetricsDto | null;
  taskCompletion: DashboardTaskCompletionDto | null;
  activityFeed: DashboardActivityItemDto[];
}
