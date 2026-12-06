import {
  ATTENDANCE_STATUSES,
  INVITE_STATUSES,
  LEAVE_REQUEST_STATUSES,
  REVIEW_SUBMISSION_STATUSES,
  type DashboardActivityItemDto,
  type DashboardAttendanceStatsDto,
  type DashboardLeadsFunnelDto,
  type DashboardLeaveSummaryDto,
  type DashboardRevenueMetricsDto,
  type DashboardSparklinePointDto,
  type DashboardTaskCompletionDto,
  type DashboardTeamOverviewDto,
} from '../shared/index.js';
import { prisma } from '../lib/prisma.js';
import { formatDbUserName } from './channel.service.js';

export interface AggregationWindow {
  startDate: string;
  endDate: string;
  todayIso: string;
  snapshotDate: string;
  startUtc: Date;
  endUtc: Date;
}

export interface AggregationPermissionsContext {
  scopedMemberIds: string[] | null;
  canViewLeads: boolean;
  canViewChat: boolean;
  canViewKb: boolean;
}

function roundPercent(numerator: number, denominator: number): number {
  if (denominator <= 0) {
    return 0;
  }
  return Math.round((numerator / denominator) * 1000) / 10;
}

function buildTrailingDateBuckets(startDate: string, endDate: string, maxDays = 14): string[] {
  const oneDayMs = 86_400_000;
  const startMs = Date.parse(`${startDate}T00:00:00.000Z`);
  const endMs = Date.parse(`${endDate}T00:00:00.000Z`);
  const boundedStartMs = Math.max(startMs, endMs - (maxDays - 1) * oneDayMs);
  const dates: string[] = [];

  for (let ms = boundedStartMs; ms <= endMs; ms += oneDayMs) {
    dates.push(new Date(ms).toISOString().slice(0, 10));
  }

  return dates;
}

function buildDailyCountSparkline(
  buckets: readonly string[],
  dateStrings: readonly string[],
): DashboardSparklinePointDto[] {
  const counts = new Map<string, number>();
  for (const day of dateStrings) {
    counts.set(day, (counts.get(day) ?? 0) + 1);
  }
  return buckets.map((date) => ({
    date: date.slice(5),
    value: counts.get(date) ?? 0,
  }));
}

export async function computeTeamOverview(
  workspaceId: string,
  window: AggregationWindow,
  scopedMemberIds: string[] | null,
): Promise<DashboardTeamOverviewDto> {
  const memberFilter = scopedMemberIds ? { id: { in: scopedMemberIds } } : {};
  const actorMemberFilter = scopedMemberIds ? { memberId: { in: scopedMemberIds } } : {};
  const authorFilter = scopedMemberIds ? { authorId: { in: scopedMemberIds } } : {};
  const pageActorFilter = scopedMemberIds ? { updatedById: { in: scopedMemberIds } } : {};

  const [
    members,
    teamsCount,
    scopedTeams,
    pendingInvites,
    attMembers,
    msgMembers,
    leaveMembers,
    pageMembers,
  ] = await Promise.all([
    prisma.member.findMany({
      where: { workspaceId, deletedAt: null, ...memberFilter },
      select: { id: true, createdAt: true },
    }),
    scopedMemberIds === null
      ? prisma.team.count({ where: { workspaceId, deletedAt: null } })
      : Promise.resolve(0),
    scopedMemberIds !== null
      ? prisma.teamMember.findMany({
          where: { workspaceId, memberId: { in: scopedMemberIds }, team: { deletedAt: null } },
          select: { teamId: true },
        })
      : Promise.resolve([]),
    scopedMemberIds === null
      ? prisma.workspaceInvite.count({
          where: {
            workspaceId,
            status: INVITE_STATUSES.PENDING,
            expiresAt: { gt: new Date() },
          },
        })
      : Promise.resolve(0),
    prisma.attendance.findMany({
      where: {
        workspaceId,
        date: { gte: window.startDate, lte: window.endDate },
        ...actorMemberFilter,
      },
      select: { memberId: true, date: true },
    }),
    prisma.message.findMany({
      where: {
        workspaceId,
        deletedAt: null,
        createdAt: { gte: window.startUtc, lte: window.endUtc },
        ...authorFilter,
      },
      select: { authorId: true, createdAt: true },
    }),
    prisma.leaveRequest.findMany({
      where: {
        workspaceId,
        deletedAt: null,
        createdAt: { gte: window.startUtc, lte: window.endUtc },
        ...actorMemberFilter,
      },
      select: { memberId: true },
    }),
    prisma.page.findMany({
      where: {
        workspaceId,
        deletedAt: null,
        updatedById: { not: null },
        updatedAt: { gte: window.startUtc, lte: window.endUtc },
        ...pageActorFilter,
      },
      select: { updatedById: true },
    }),
  ]);

  const memberIds = new Set(members.map((m) => m.id));
  const activeSet = new Set<string>();
  const activeDateEvents: string[] = [];

  for (const row of attMembers) {
    if (memberIds.has(row.memberId)) {
      activeSet.add(row.memberId);
      activeDateEvents.push(row.date);
    }
  }
  for (const row of msgMembers) {
    if (memberIds.has(row.authorId)) {
      activeSet.add(row.authorId);
      activeDateEvents.push(row.createdAt.toISOString().slice(0, 10));
    }
  }
  for (const row of leaveMembers) {
    if (memberIds.has(row.memberId)) {
      activeSet.add(row.memberId);
    }
  }
  for (const row of pageMembers) {
    if (row.updatedById && memberIds.has(row.updatedById)) {
      activeSet.add(row.updatedById);
    }
  }

  const totalMembers = members.length;
  const activeInPeriod = activeSet.size;
  const inactiveInPeriod = Math.max(0, totalMembers - activeInPeriod);
  const teamCount =
    scopedMemberIds === null ? teamsCount : new Set(scopedTeams.map((entry) => entry.teamId)).size;

  const buckets = buildTrailingDateBuckets(window.startDate, window.endDate, 10);

  return {
    totalMembers,
    activeInPeriod,
    inactiveInPeriod,
    teamCount,
    invitedPending: pendingInvites,
    sparkline: buildDailyCountSparkline(buckets, activeDateEvents),
  };
}

export async function computeLeaveSummary(
  workspaceId: string,
  window: AggregationWindow,
  scopedMemberIds: string[] | null,
): Promise<DashboardLeaveSummaryDto> {
  const memberFilter = scopedMemberIds ? { memberId: { in: scopedMemberIds } } : {};
  const year = Number(window.endDate.slice(0, 4));

  const [requests, balances] = await Promise.all([
    prisma.leaveRequest.findMany({
      where: {
        workspaceId,
        deletedAt: null,
        ...memberFilter,
      },
      select: {
        status: true,
        startDate: true,
        endDate: true,
        createdAt: true,
      },
    }),
    prisma.leaveBalance.findMany({
      where: {
        workspaceId,
        year,
        ...memberFilter,
      },
      select: {
        allocated: true,
        used: true,
        pending: true,
      },
    }),
  ]);

  let pendingCount = 0;
  let approvedCount = 0;
  let approvedUpcomingCount = 0;
  let rejectedCount = 0;
  let cancelledCount = 0;
  const periodDates: string[] = [];

  for (const req of requests) {
    const inPeriod = req.startDate <= window.endDate && req.endDate >= window.startDate;
    if (req.status === LEAVE_REQUEST_STATUSES.PENDING) {
      pendingCount += 1;
      if (inPeriod) {
        periodDates.push(req.createdAt.toISOString().slice(0, 10));
      }
    } else if (req.status === LEAVE_REQUEST_STATUSES.APPROVED) {
      if (inPeriod) {
        approvedCount += 1;
        periodDates.push(req.startDate);
      }
      if (req.endDate >= window.todayIso) {
        approvedUpcomingCount += 1;
      }
    } else if (req.status === LEAVE_REQUEST_STATUSES.REJECTED && inPeriod) {
      rejectedCount += 1;
    } else if (req.status === LEAVE_REQUEST_STATUSES.CANCELLED && inPeriod) {
      cancelledCount += 1;
    }
  }

  let allocatedDaysTotal = 0;
  let usedDaysTotal = 0;
  let pendingDaysTotal = 0;
  for (const bal of balances) {
    allocatedDaysTotal += bal.allocated;
    usedDaysTotal += bal.used;
    pendingDaysTotal += bal.pending;
  }

  const remainingDaysTotal = Math.max(
    0,
    Math.round((allocatedDaysTotal - usedDaysTotal - pendingDaysTotal) * 10) / 10,
  );
  const buckets = buildTrailingDateBuckets(window.startDate, window.endDate, 10);

  return {
    pendingCount,
    approvedUpcomingCount,
    rejectedCount,
    allocatedDaysTotal: Math.round(allocatedDaysTotal * 10) / 10,
    usedDaysTotal: Math.round(usedDaysTotal * 10) / 10,
    remainingDaysTotal,
    byStatus: [
      { status: LEAVE_REQUEST_STATUSES.PENDING, label: 'Pending', count: pendingCount },
      { status: LEAVE_REQUEST_STATUSES.APPROVED, label: 'Approved', count: approvedCount },
      { status: LEAVE_REQUEST_STATUSES.REJECTED, label: 'Rejected', count: rejectedCount },
      { status: LEAVE_REQUEST_STATUSES.CANCELLED, label: 'Cancelled', count: cancelledCount },
    ],
    sparkline: buildDailyCountSparkline(buckets, periodDates),
  };
}

export async function computeAttendanceStats(
  workspaceId: string,
  window: AggregationWindow,
  scopedMemberIds: string[] | null,
  totalTargetMembers: number,
): Promise<DashboardAttendanceStatsDto> {
  const memberFilter = scopedMemberIds ? { memberId: { in: scopedMemberIds } } : {};

  const [attendanceRows, approvedLeavesOnSnapshot] = await Promise.all([
    prisma.attendance.findMany({
      where: {
        workspaceId,
        date: { gte: window.startDate, lte: window.endDate },
        ...memberFilter,
      },
      select: {
        memberId: true,
        date: true,
        status: true,
        totalMinutes: true,
      },
    }),
    prisma.leaveRequest.findMany({
      where: {
        workspaceId,
        deletedAt: null,
        status: LEAVE_REQUEST_STATUSES.APPROVED,
        startDate: { lte: window.snapshotDate },
        endDate: { gte: window.snapshotDate },
        ...memberFilter,
      },
      select: { memberId: true },
    }),
  ]);

  let presentCount = 0;
  let lateCount = 0;
  let halfDayCount = 0;
  let totalMinutesSum = 0;
  const accountedSnapshotMembers = new Set<string>(approvedLeavesOnSnapshot.map((l) => l.memberId));
  const dailyMap = new Map<string, { present: number; late: number }>();

  for (const row of attendanceRows) {
    totalMinutesSum += row.totalMinutes;
    const dayEntry = dailyMap.get(row.date) ?? { present: 0, late: 0 };
    if (row.status === ATTENDANCE_STATUSES.LATE) {
      dayEntry.late += 1;
    } else if (
      row.status === ATTENDANCE_STATUSES.PRESENT ||
      row.status === ATTENDANCE_STATUSES.HALF_DAY
    ) {
      dayEntry.present += 1;
    }
    dailyMap.set(row.date, dayEntry);

    if (row.date === window.snapshotDate) {
      accountedSnapshotMembers.add(row.memberId);
      if (row.status === ATTENDANCE_STATUSES.LATE) {
        lateCount += 1;
      } else if (row.status === ATTENDANCE_STATUSES.HALF_DAY) {
        halfDayCount += 1;
      } else if (row.status === ATTENDANCE_STATUSES.PRESENT) {
        presentCount += 1;
      }
    }
  }

  const onLeaveCount = approvedLeavesOnSnapshot.length;
  const absentCount = Math.max(0, totalTargetMembers - accountedSnapshotMembers.size);
  const averageMinutesWorked =
    attendanceRows.length > 0 ? Math.round(totalMinutesSum / attendanceRows.length) : 0;

  const trendDates = buildTrailingDateBuckets(window.startDate, window.endDate, 10);
  const trend = trendDates.map((date) => {
    const entry = dailyMap.get(date) ?? { present: 0, late: 0 };
    const tracked = entry.present + entry.late;
    return {
      date: date.slice(5),
      present: entry.present,
      late: entry.late,
      absent: Math.max(0, totalTargetMembers - tracked),
    };
  });

  return {
    snapshotDate: window.snapshotDate,
    totalTargetMembers,
    presentCount,
    lateCount,
    halfDayCount,
    onLeaveCount,
    absentCount,
    averageMinutesWorked,
    trend,
    sparkline: trend.map((pt) => ({ date: pt.date, value: pt.present + pt.late })),
  };
}

export async function computeLeadsWidgets(
  workspaceId: string,
  window: AggregationWindow,
  scopedMemberIds: string[] | null,
): Promise<{
  leadsFunnel: DashboardLeadsFunnelDto;
  revenueMetrics: DashboardRevenueMetricsDto;
}> {
  const leadScopeFilter = scopedMemberIds
    ? {
        OR: [{ assigneeId: { in: scopedMemberIds } }, { createdById: { in: scopedMemberIds } }],
      }
    : {};

  const [stages, leads] = await Promise.all([
    prisma.pipelineStage.findMany({
      where: { workspaceId, deletedAt: null },
      orderBy: { position: 'asc' },
      select: { id: true, name: true, color: true, isWon: true, isLost: true },
    }),
    prisma.lead.findMany({
      where: {
        workspaceId,
        deletedAt: null,
        createdAt: { lte: window.endUtc },
        ...leadScopeFilter,
      },
      select: {
        id: true,
        stageId: true,
        estimatedValue: true,
        wonAt: true,
        lostAt: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
  ]);

  const wonStageIds = new Set(stages.filter((s) => s.isWon).map((s) => s.id));
  const lostStageIds = new Set(stages.filter((s) => s.isLost).map((s) => s.id));

  const stageCounts = new Map<string, { count: number; value: number }>();
  let wonLeads = 0;
  let lostLeads = 0;
  let openLeads = 0;
  let wonDealCount = 0;
  let wonDealValue = 0;
  let openPipelineValue = 0;
  const createdDates: string[] = [];
  const wonDates: string[] = [];
  const monthlyMap = new Map<string, { wonValue: number; pipelineValue: number }>();

  for (const lead of leads) {
    const existing = stageCounts.get(lead.stageId) ?? { count: 0, value: 0 };
    existing.count += 1;
    existing.value += lead.estimatedValue;
    stageCounts.set(lead.stageId, existing);

    const createdIso = lead.createdAt.toISOString().slice(0, 10);
    if (lead.createdAt >= window.startUtc && lead.createdAt <= window.endUtc) {
      createdDates.push(createdIso);
    }

    const monthKey = createdIso.slice(0, 7);
    const monthBucket = monthlyMap.get(monthKey) ?? { wonValue: 0, pipelineValue: 0 };

    if (wonStageIds.has(lead.stageId)) {
      wonLeads += 1;
      const winTimestamp = lead.wonAt ?? lead.updatedAt;
      if (winTimestamp >= window.startUtc && winTimestamp <= window.endUtc) {
        wonDealCount += 1;
        wonDealValue += lead.estimatedValue;
        wonDates.push(winTimestamp.toISOString().slice(0, 10));
        const winMonth = winTimestamp.toISOString().slice(0, 7);
        const winBucket = monthlyMap.get(winMonth) ?? { wonValue: 0, pipelineValue: 0 };
        winBucket.wonValue += lead.estimatedValue;
        monthlyMap.set(winMonth, winBucket);
      }
    } else if (lostStageIds.has(lead.stageId)) {
      lostLeads += 1;
    } else {
      openLeads += 1;
      openPipelineValue += lead.estimatedValue;
      monthBucket.pipelineValue += lead.estimatedValue;
      monthlyMap.set(monthKey, monthBucket);
    }
  }

  const totalLeads = leads.length;
  const funnelStages = stages.map((stage) => {
    const agg = stageCounts.get(stage.id) ?? { count: 0, value: 0 };
    return {
      stageId: stage.id,
      stageName: stage.name,
      color: stage.color,
      count: agg.count,
      totalValue: Math.round(agg.value),
      conversionPercent: roundPercent(agg.count, totalLeads),
    };
  });

  const buckets = buildTrailingDateBuckets(window.startDate, window.endDate, 10);
  const monthlySeries = Array.from(monthlyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-6)
    .map(([period, vals]) => ({
      period,
      wonValue: Math.round(vals.wonValue),
      pipelineValue: Math.round(vals.pipelineValue),
    }));

  return {
    leadsFunnel: {
      totalLeads,
      openLeads,
      wonLeads,
      lostLeads,
      overallConversionRate: roundPercent(wonLeads, totalLeads),
      stages: funnelStages,
      sparkline: buildDailyCountSparkline(buckets, createdDates),
    },
    revenueMetrics: {
      wonDealCount,
      wonDealValue: Math.round(wonDealValue),
      openPipelineValue: Math.round(openPipelineValue),
      averageDealValue: wonDealCount > 0 ? Math.round(wonDealValue / wonDealCount) : 0,
      monthlySeries,
      sparkline: buildDailyCountSparkline(buckets, wonDates),
    },
  };
}

export async function computeTaskCompletion(
  workspaceId: string,
  window: AggregationWindow,
  scopedMemberIds: string[] | null,
): Promise<DashboardTaskCompletionDto> {
  const checklistFilter = scopedMemberIds ? { memberId: { in: scopedMemberIds } } : {};
  const reviewFilter = scopedMemberIds
    ? {
        OR: [{ reviewerId: { in: scopedMemberIds } }, { revieweeId: { in: scopedMemberIds } }],
      }
    : {};

  const [checklistItems, reviews] = await Promise.all([
    prisma.checklistItem.findMany({
      where: {
        workspaceId,
        checklist: {
          isTemplate: false,
          deletedAt: null,
          ...checklistFilter,
        },
      },
      select: { isCompleted: true, completedAt: true },
    }),
    prisma.review.findMany({
      where: {
        workspaceId,
        deletedAt: null,
        ...reviewFilter,
      },
      select: { status: true, submittedAt: true },
    }),
  ]);

  let checklistItemsCompleted = 0;
  const completedDates: string[] = [];

  for (const item of checklistItems) {
    if (item.isCompleted) {
      checklistItemsCompleted += 1;
      if (
        item.completedAt &&
        item.completedAt >= window.startUtc &&
        item.completedAt <= window.endUtc
      ) {
        completedDates.push(item.completedAt.toISOString().slice(0, 10));
      }
    }
  }

  let reviewsSubmitted = 0;
  for (const rev of reviews) {
    if (rev.status === REVIEW_SUBMISSION_STATUSES.SUBMITTED) {
      reviewsSubmitted += 1;
      if (
        rev.submittedAt &&
        rev.submittedAt >= window.startUtc &&
        rev.submittedAt <= window.endUtc
      ) {
        completedDates.push(rev.submittedAt.toISOString().slice(0, 10));
      }
    }
  }

  const checklistItemsTotal = checklistItems.length;
  const reviewsTotal = reviews.length;
  const totalTasks = checklistItemsTotal + reviewsTotal;
  const completedTasks = checklistItemsCompleted + reviewsSubmitted;
  const buckets = buildTrailingDateBuckets(window.startDate, window.endDate, 10);

  return {
    checklistItemsTotal,
    checklistItemsCompleted,
    reviewsTotal,
    reviewsSubmitted,
    totalTasks,
    completedTasks,
    completionRate: roundPercent(completedTasks, totalTasks),
    breakdown: [
      {
        category: 'Onboarding Tasks',
        completed: checklistItemsCompleted,
        pending: checklistItemsTotal - checklistItemsCompleted,
        ratePercent: roundPercent(checklistItemsCompleted, checklistItemsTotal),
      },
      {
        category: 'Performance Reviews',
        completed: reviewsSubmitted,
        pending: reviewsTotal - reviewsSubmitted,
        ratePercent: roundPercent(reviewsSubmitted, reviewsTotal),
      },
    ],
    sparkline: buildDailyCountSparkline(buckets, completedDates),
  };
}

export async function computeActivityFeed(
  workspaceId: string,
  window: AggregationWindow,
  ctx: AggregationPermissionsContext,
): Promise<DashboardActivityItemDto[]> {
  const { scopedMemberIds, canViewChat, canViewKb, canViewLeads } = ctx;
  const items: DashboardActivityItemDto[] = [];

  const [messages, leaves, leads, pages, reviews] = await Promise.all([
    canViewChat
      ? prisma.message.findMany({
          where: {
            workspaceId,
            deletedAt: null,
            threadParentId: null,
            createdAt: { gte: window.startUtc, lte: window.endUtc },
            ...(scopedMemberIds ? { authorId: { in: scopedMemberIds } } : {}),
          },
          orderBy: { createdAt: 'desc' },
          take: 6,
          select: {
            id: true,
            channelId: true,
            content: true,
            createdAt: true,
            channel: { select: { name: true } },
            author: {
              select: { user: { select: { firstName: true, lastName: true, email: true } } },
            },
          },
        })
      : Promise.resolve([]),
    prisma.leaveRequest.findMany({
      where: {
        workspaceId,
        deletedAt: null,
        createdAt: { gte: window.startUtc, lte: window.endUtc },
        ...(scopedMemberIds ? { memberId: { in: scopedMemberIds } } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 6,
      select: {
        id: true,
        status: true,
        startDate: true,
        endDate: true,
        createdAt: true,
        leaveType: { select: { name: true } },
        member: { select: { user: { select: { firstName: true, lastName: true, email: true } } } },
      },
    }),
    canViewLeads
      ? prisma.leadActivity.findMany({
          where: {
            workspaceId,
            createdAt: { gte: window.startUtc, lte: window.endUtc },
            lead: { deletedAt: null },
            ...(scopedMemberIds
              ? {
                  OR: [
                    { actorId: { in: scopedMemberIds } },
                    { lead: { assigneeId: { in: scopedMemberIds } } },
                  ],
                }
              : {}),
          },
          orderBy: { createdAt: 'desc' },
          take: 6,
          select: {
            id: true,
            content: true,
            createdAt: true,
            lead: { select: { name: true } },
            actor: {
              select: { user: { select: { firstName: true, lastName: true, email: true } } },
            },
          },
        })
      : Promise.resolve([]),
    canViewKb
      ? prisma.page.findMany({
          where: {
            workspaceId,
            deletedAt: null,
            updatedAt: { gte: window.startUtc, lte: window.endUtc },
            ...(scopedMemberIds
              ? {
                  OR: [
                    { authorId: { in: scopedMemberIds } },
                    { updatedById: { in: scopedMemberIds } },
                  ],
                }
              : {}),
          },
          orderBy: { updatedAt: 'desc' },
          take: 5,
          select: {
            id: true,
            title: true,
            status: true,
            updatedAt: true,
            updatedBy: {
              select: { user: { select: { firstName: true, lastName: true, email: true } } },
            },
            author: {
              select: { user: { select: { firstName: true, lastName: true, email: true } } },
            },
          },
        })
      : Promise.resolve([]),
    prisma.review.findMany({
      where: {
        workspaceId,
        deletedAt: null,
        status: REVIEW_SUBMISSION_STATUSES.SUBMITTED,
        submittedAt: { gte: window.startUtc, lte: window.endUtc },
        ...(scopedMemberIds ? { revieweeId: { in: scopedMemberIds } } : {}),
      },
      orderBy: { submittedAt: 'desc' },
      take: 4,
      select: {
        id: true,
        reviewType: true,
        submittedAt: true,
        cycle: { select: { name: true } },
        reviewee: {
          select: { user: { select: { firstName: true, lastName: true, email: true } } },
        },
      },
    }),
  ]);

  for (const msg of messages) {
    const actorName = formatDbUserName(msg.author.user);
    items.push({
      id: `msg-${msg.id}`,
      source: 'message',
      title: `New message in #${msg.channel.name}`,
      subtitle: msg.content.slice(0, 80),
      actorName,
      timestamp: msg.createdAt.toISOString(),
      href: `/chat/${msg.channelId}`,
    });
  }

  for (const leave of leaves) {
    const actorName = formatDbUserName(leave.member.user);
    items.push({
      id: `leave-${leave.id}`,
      source: 'leave',
      title: `${leave.leaveType.name} (${leave.status})`,
      subtitle: `${leave.startDate} to ${leave.endDate}`,
      actorName,
      timestamp: leave.createdAt.toISOString(),
      href: '/hr',
    });
  }

  for (const act of leads) {
    const actorName = act.actor ? formatDbUserName(act.actor.user) : 'System';
    items.push({
      id: `lead-${act.id}`,
      source: 'lead',
      title: `Lead update: ${act.lead.name}`,
      subtitle: act.content.slice(0, 80),
      actorName,
      timestamp: act.createdAt.toISOString(),
      href: '/leads',
    });
  }

  for (const page of pages) {
    const actor = page.updatedBy ?? page.author;
    const actorName = actor ? formatDbUserName(actor.user) : 'Team member';
    items.push({
      id: `kb-${page.id}`,
      source: 'kb',
      title: `Wiki page (${page.status}): ${page.title}`,
      subtitle: 'Knowledge Base document updated',
      actorName,
      timestamp: page.updatedAt.toISOString(),
      href: `/kb/${page.id}`,
    });
  }

  for (const rev of reviews) {
    const revieweeName = formatDbUserName(rev.reviewee.user);
    items.push({
      id: `rev-${rev.id}`,
      source: 'review',
      title: `${rev.reviewType} review submitted`,
      subtitle: `${rev.cycle.name} for ${revieweeName}`,
      actorName: revieweeName,
      timestamp: (rev.submittedAt ?? new Date()).toISOString(),
      href: '/hr/reviews',
    });
  }

  return items.sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 15);
}
