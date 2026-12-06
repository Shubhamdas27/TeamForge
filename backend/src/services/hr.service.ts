import {
  DEFAULT_LEAVE_TYPES,
  LEAVE_REQUEST_STATUSES,
  NOTIFICATION_TYPES,
  PERMISSIONS,
  type AdjustLeaveBalanceInput,
  type CreateHolidayInput,
  type CreateLeaveRequestInput,
  type CreateLeaveTypeInput,
  type HolidayDto,
  type LeaveBalanceDto,
  type LeaveRequestDto,
  type LeaveRequestStatus,
  type LeaveTypeDto,
  type ListHolidaysQuery,
  type ListLeaveBalancesQuery,
  type ListLeaveRequestsQuery,
  type Permission,
  type UpdateHolidayInput,
  type UpdateLeaveTypeInput,
} from '../shared/index.js';
import { prisma } from '../lib/prisma.js';
import { BadRequestError, ConflictError, ForbiddenError, NotFoundError } from '../utils/errors.js';
import { formatDbUserName } from './channel.service.js';
import { notifyLeaveRequested, notifyLeaveReviewed } from './email.service.js';
import {
  calculateWorkingDays,
  getTeamPeerMemberIds,
  hrPersonInclude,
  resolveVisibleHrMemberIds,
  roundLeaveDays,
  toHrPersonDto,
} from './hr-scope.js';
import { parseRolePermissions } from './mappers.js';
import { dispatchMemberNotificationsSafe } from './notifications.service.js';

function toLeaveTypeDto(row: {
  id: string;
  workspaceId: string;
  name: string;
  code: string;
  defaultAllocation: number;
  isPaid: boolean;
  requiresApproval: boolean;
  color: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}): LeaveTypeDto {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    name: row.name,
    code: row.code,
    defaultAllocation: row.defaultAllocation,
    isPaid: row.isPaid,
    requiresApproval: row.requiresApproval,
    color: row.color,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toLeaveBalanceDto(row: {
  id: string;
  workspaceId: string;
  memberId: string;
  leaveTypeId: string;
  year: number;
  allocated: number;
  used: number;
  pending: number;
  updatedAt: Date;
  member: {
    user: { firstName: string | null; lastName: string | null; email: string };
  };
  leaveType: {
    name: string;
    code: string;
    color: string;
  };
}): LeaveBalanceDto {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    memberId: row.memberId,
    memberName: formatDbUserName(row.member.user),
    leaveTypeId: row.leaveTypeId,
    leaveTypeName: row.leaveType.name,
    leaveTypeCode: row.leaveType.code,
    leaveTypeColor: row.leaveType.color,
    year: row.year,
    allocated: row.allocated,
    used: row.used,
    pending: row.pending,
    remaining: Math.max(0, roundLeaveDays(row.allocated - row.used - row.pending)),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toLeaveRequestDto(row: {
  id: string;
  workspaceId: string;
  memberId: string;
  leaveTypeId: string;
  startDate: string;
  endDate: string;
  days: number;
  isHalfDay: boolean;
  reason: string;
  status: string;
  approverId: string | null;
  reviewComment: string | null;
  reviewedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  member: {
    id: string;
    user: {
      id: string;
      firstName: string | null;
      lastName: string | null;
      email: string;
      avatarUrl: string | null;
    };
  };
  approver: {
    id: string;
    user: {
      id: string;
      firstName: string | null;
      lastName: string | null;
      email: string;
      avatarUrl: string | null;
    };
  } | null;
  leaveType: {
    id: string;
    name: string;
    code: string;
    color: string;
    isPaid: boolean;
  };
}): LeaveRequestDto {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    memberId: row.memberId,
    member: toHrPersonDto(row.member),
    leaveTypeId: row.leaveTypeId,
    leaveType: row.leaveType,
    startDate: row.startDate,
    endDate: row.endDate,
    days: row.days,
    isHalfDay: row.isHalfDay,
    reason: row.reason,
    status: row.status as LeaveRequestStatus,
    approverId: row.approverId,
    approver: row.approver ? toHrPersonDto(row.approver) : null,
    reviewComment: row.reviewComment,
    reviewedAt: row.reviewedAt ? row.reviewedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toHolidayDto(row: {
  id: string;
  workspaceId: string;
  name: string;
  date: string;
  isRegional: boolean;
  region: string | null;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}): HolidayDto {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    name: row.name,
    date: row.date,
    isRegional: row.isRegional,
    region: row.region,
    description: row.description,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

const leaveRequestInclude = {
  member: { include: hrPersonInclude },
  approver: { include: hrPersonInclude },
  leaveType: {
    select: {
      id: true,
      name: true,
      code: true,
      color: true,
      isPaid: true,
    },
  },
} as const;

export async function ensureDefaultLeaveTypes(workspaceId: string): Promise<void> {
  const count = await prisma.leaveType.count({
    where: { workspaceId, deletedAt: null },
  });
  if (count > 0) {
    return;
  }

  await prisma.leaveType.createMany({
    data: DEFAULT_LEAVE_TYPES.map((lt) => ({
      workspaceId,
      name: lt.name,
      code: lt.code,
      defaultAllocation: lt.defaultAllocation,
      color: lt.color,
      isPaid: lt.isPaid,
      requiresApproval: lt.requiresApproval,
    })),
  });
}

export async function listLeaveTypes(workspaceId: string): Promise<LeaveTypeDto[]> {
  await ensureDefaultLeaveTypes(workspaceId);
  const rows = await prisma.leaveType.findMany({
    where: { workspaceId, deletedAt: null },
    orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
  });
  return rows.map(toLeaveTypeDto);
}

export async function createLeaveType(
  workspaceId: string,
  input: CreateLeaveTypeInput,
): Promise<LeaveTypeDto> {
  const normalizedCode = input.code.toUpperCase();
  const existing = await prisma.leaveType.findFirst({
    where: { workspaceId, code: normalizedCode, deletedAt: null },
    select: { id: true },
  });
  if (existing) {
    throw new ConflictError(`Leave type code "${normalizedCode}" already exists`);
  }

  const created = await prisma.leaveType.create({
    data: {
      workspaceId,
      name: input.name,
      code: normalizedCode,
      defaultAllocation: input.defaultAllocation,
      isPaid: input.isPaid ?? true,
      requiresApproval: input.requiresApproval ?? true,
      color: input.color ?? '#3b82f6',
    },
  });

  return toLeaveTypeDto(created);
}

export async function updateLeaveType(
  workspaceId: string,
  leaveTypeId: string,
  input: UpdateLeaveTypeInput,
): Promise<LeaveTypeDto> {
  const existing = await prisma.leaveType.findFirst({
    where: { id: leaveTypeId, workspaceId, deletedAt: null },
    select: { id: true },
  });
  if (!existing) {
    throw new NotFoundError('Leave type');
  }

  const updated = await prisma.leaveType.update({
    where: { id: existing.id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.defaultAllocation !== undefined
        ? { defaultAllocation: input.defaultAllocation }
        : {}),
      ...(input.isPaid !== undefined ? { isPaid: input.isPaid } : {}),
      ...(input.requiresApproval !== undefined ? { requiresApproval: input.requiresApproval } : {}),
      ...(input.color !== undefined ? { color: input.color } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
  });

  return toLeaveTypeDto(updated);
}

export async function deleteLeaveType(workspaceId: string, leaveTypeId: string): Promise<void> {
  const existing = await prisma.leaveType.findFirst({
    where: { id: leaveTypeId, workspaceId, deletedAt: null },
    select: { id: true },
  });
  if (!existing) {
    throw new NotFoundError('Leave type');
  }

  const pendingCount = await prisma.leaveRequest.count({
    where: {
      workspaceId,
      leaveTypeId: existing.id,
      status: LEAVE_REQUEST_STATUSES.PENDING,
      deletedAt: null,
    },
  });
  if (pendingCount > 0) {
    throw new ConflictError('Cannot delete a leave type with pending leave requests');
  }

  await prisma.leaveType.update({
    where: { id: existing.id },
    data: { deletedAt: new Date(), isActive: false },
  });
}

async function ensureBalancesForMembersYear(
  workspaceId: string,
  memberIds: readonly string[],
  year: number,
): Promise<void> {
  if (memberIds.length === 0) {
    return;
  }

  await ensureDefaultLeaveTypes(workspaceId);
  const activeTypes = await prisma.leaveType.findMany({
    where: { workspaceId, deletedAt: null, isActive: true },
    select: { id: true, defaultAllocation: true },
  });

  if (activeTypes.length === 0) {
    return;
  }

  const existingRows = await prisma.leaveBalance.findMany({
    where: {
      workspaceId,
      memberId: { in: [...memberIds] },
      year,
    },
    select: { memberId: true, leaveTypeId: true },
  });

  const existingKeys = new Set(existingRows.map((row) => `${row.memberId}:${row.leaveTypeId}`));
  const missing: Array<{
    workspaceId: string;
    memberId: string;
    leaveTypeId: string;
    year: number;
    allocated: number;
  }> = [];

  for (const memberId of memberIds) {
    for (const leaveType of activeTypes) {
      const key = `${memberId}:${leaveType.id}`;
      if (!existingKeys.has(key)) {
        missing.push({
          workspaceId,
          memberId,
          leaveTypeId: leaveType.id,
          year,
          allocated: leaveType.defaultAllocation,
        });
      }
    }
  }

  if (missing.length > 0) {
    await prisma.leaveBalance.createMany({
      data: missing,
      skipDuplicates: true,
    });
  }
}

export async function listLeaveBalances(
  workspaceId: string,
  actorMemberId: string,
  permissions: readonly Permission[],
  query: ListLeaveBalancesQuery,
): Promise<LeaveBalanceDto[]> {
  const year = query.year ?? new Date().getUTCFullYear();
  const scope = query.memberId ? undefined : 'self';
  const visibleIds = await resolveVisibleHrMemberIds(
    workspaceId,
    actorMemberId,
    permissions,
    scope,
    query.memberId,
  );

  const targetIds = visibleIds ?? [actorMemberId];
  await ensureBalancesForMembersYear(workspaceId, targetIds, year);

  const rows = await prisma.leaveBalance.findMany({
    where: {
      workspaceId,
      memberId: { in: targetIds },
      year,
      leaveType: { deletedAt: null },
    },
    include: {
      member: { include: hrPersonInclude },
      leaveType: { select: { name: true, code: true, color: true } },
    },
    orderBy: { leaveType: { name: 'asc' } },
  });

  return rows.map(toLeaveBalanceDto);
}

export async function adjustLeaveBalance(
  workspaceId: string,
  input: AdjustLeaveBalanceInput,
): Promise<LeaveBalanceDto> {
  const [member, leaveType] = await Promise.all([
    prisma.member.findFirst({
      where: { id: input.memberId, workspaceId, deletedAt: null },
      select: { id: true },
    }),
    prisma.leaveType.findFirst({
      where: { id: input.leaveTypeId, workspaceId, deletedAt: null },
      select: { id: true },
    }),
  ]);

  if (!member) {
    throw new NotFoundError('Workspace member');
  }
  if (!leaveType) {
    throw new NotFoundError('Leave type');
  }

  const updated = await prisma.leaveBalance.upsert({
    where: {
      memberId_leaveTypeId_year: {
        memberId: input.memberId,
        leaveTypeId: input.leaveTypeId,
        year: input.year,
      },
    },
    update: { allocated: input.allocated },
    create: {
      workspaceId,
      memberId: input.memberId,
      leaveTypeId: input.leaveTypeId,
      year: input.year,
      allocated: input.allocated,
    },
    include: {
      member: { include: hrPersonInclude },
      leaveType: { select: { name: true, code: true, color: true } },
    },
  });

  return toLeaveBalanceDto(updated);
}

export async function listLeaveRequests(
  workspaceId: string,
  actorMemberId: string,
  permissions: readonly Permission[],
  query: ListLeaveRequestsQuery,
): Promise<LeaveRequestDto[]> {
  const visibleIds = await resolveVisibleHrMemberIds(
    workspaceId,
    actorMemberId,
    permissions,
    query.scope,
    query.memberId,
  );

  const rows = await prisma.leaveRequest.findMany({
    where: {
      workspaceId,
      deletedAt: null,
      ...(visibleIds ? { memberId: { in: visibleIds } } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(query.year ? { startDate: { startsWith: `${query.year}-` } } : {}),
    },
    include: leaveRequestInclude,
    orderBy: [{ createdAt: 'desc' }],
  });

  return rows.map(toLeaveRequestDto);
}

async function resolveApproverRecipients(
  workspaceId: string,
  requesterMemberId: string,
): Promise<{ memberIds: string[]; emails: string[] }> {
  const [peerIds, candidates] = await Promise.all([
    getTeamPeerMemberIds(workspaceId, requesterMemberId),
    prisma.member.findMany({
      where: {
        workspaceId,
        deletedAt: null,
        id: { not: requesterMemberId },
      },
      include: {
        user: { select: { email: true } },
        role: { select: { permissions: true } },
      },
    }),
  ]);

  const peerSet = new Set(peerIds);
  const memberIds: string[] = [];
  const emails: string[] = [];

  for (const candidate of candidates) {
    const perms = parseRolePermissions(candidate.role.permissions);
    const isGlobalApprover =
      perms.includes(PERMISSIONS.HR_MANAGE) ||
      (perms.includes(PERMISSIONS.HR_APPROVE_LEAVE) && perms.includes(PERMISSIONS.HR_READ_ALL));
    const isTeamApprover =
      perms.includes(PERMISSIONS.HR_APPROVE_LEAVE) && peerSet.has(candidate.id);

    if (isGlobalApprover || isTeamApprover) {
      memberIds.push(candidate.id);
      emails.push(candidate.user.email);
    }
  }

  return { memberIds, emails };
}

export async function createLeaveRequest(
  workspaceId: string,
  memberId: string,
  input: CreateLeaveRequestInput,
): Promise<LeaveRequestDto> {
  const leaveType = await prisma.leaveType.findFirst({
    where: {
      id: input.leaveTypeId,
      workspaceId,
      deletedAt: null,
      isActive: true,
    },
  });

  if (!leaveType) {
    throw new NotFoundError('Active leave type');
  }

  const holidays = await prisma.holiday.findMany({
    where: {
      workspaceId,
      deletedAt: null,
      isRegional: false,
      date: {
        gte: input.startDate,
        lte: input.endDate,
      },
    },
    select: { date: true },
  });

  const holidayDates = new Set(holidays.map((item) => item.date));
  const days = calculateWorkingDays(
    input.startDate,
    input.endDate,
    holidayDates,
    Boolean(input.isHalfDay),
  );

  const overlap = await prisma.leaveRequest.findFirst({
    where: {
      workspaceId,
      memberId,
      deletedAt: null,
      status: { in: [LEAVE_REQUEST_STATUSES.PENDING, LEAVE_REQUEST_STATUSES.APPROVED] },
      startDate: { lte: input.endDate },
      endDate: { gte: input.startDate },
    },
    select: { id: true },
  });

  if (overlap) {
    throw new ConflictError('You already have a pending or approved leave overlapping those dates');
  }

  const year = Number(input.startDate.slice(0, 4));
  await ensureBalancesForMembersYear(workspaceId, [memberId], year);

  const created = await prisma.$transaction(async (tx) => {
    const balance = await tx.leaveBalance.findUnique({
      where: {
        memberId_leaveTypeId_year: {
          memberId,
          leaveTypeId: leaveType.id,
          year,
        },
      },
    });

    if (!balance) {
      throw new NotFoundError('Leave balance');
    }

    const remaining = roundLeaveDays(balance.allocated - balance.used - balance.pending);
    if (remaining < days) {
      throw new BadRequestError(
        `Insufficient ${leaveType.name} balance: requested ${days} day(s), remaining ${Math.max(0, remaining)} day(s)`,
      );
    }

    const autoApproved = !leaveType.requiresApproval;
    await tx.leaveBalance.update({
      where: { id: balance.id },
      data: autoApproved
        ? { used: roundLeaveDays(balance.used + days) }
        : { pending: roundLeaveDays(balance.pending + days) },
    });

    return tx.leaveRequest.create({
      data: {
        workspaceId,
        memberId,
        leaveTypeId: leaveType.id,
        startDate: input.startDate,
        endDate: input.endDate,
        days,
        isHalfDay: Boolean(input.isHalfDay),
        reason: input.reason,
        status: autoApproved ? LEAVE_REQUEST_STATUSES.APPROVED : LEAVE_REQUEST_STATUSES.PENDING,
        ...(autoApproved ? { approverId: memberId, reviewedAt: new Date() } : {}),
      },
      include: leaveRequestInclude,
    });
  });

  const dto = toLeaveRequestDto(created);
  if (dto.status === LEAVE_REQUEST_STATUSES.PENDING) {
    const approverRecipients = await resolveApproverRecipients(workspaceId, memberId);
    await notifyLeaveRequested({
      requesterName: dto.member.name,
      leaveTypeName: dto.leaveType.name,
      startDate: dto.startDate,
      endDate: dto.endDate,
      days: dto.days,
      reason: dto.reason,
      approverEmails: approverRecipients.emails,
    });
    await dispatchMemberNotificationsSafe(workspaceId, approverRecipients.memberIds, {
      type: NOTIFICATION_TYPES.LEAVE_REQUESTED,
      title: `Leave approval needed: ${dto.member.name}`,
      body: `${dto.member.name} requested ${dto.days} day(s) of ${dto.leaveType.name} (${dto.startDate} to ${dto.endDate}).`,
      href: '/hr/approvals',
      actorName: dto.member.name,
      skipEmail: true,
    });
  }

  return dto;
}

async function reviewLeaveRequest(
  workspaceId: string,
  requestId: string,
  approverMemberId: string,
  permissions: readonly Permission[],
  decision: 'approved' | 'rejected',
  comment?: string,
): Promise<LeaveRequestDto> {
  const hasHrManage = permissions.includes(PERMISSIONS.HR_MANAGE);
  const canReadAll = hasHrManage || permissions.includes(PERMISSIONS.HR_READ_ALL);
  const teamPeerIds = canReadAll ? null : await getTeamPeerMemberIds(workspaceId, approverMemberId);

  const updated = await prisma.$transaction(async (tx) => {
    const existing = await tx.leaveRequest.findFirst({
      where: { id: requestId, workspaceId, deletedAt: null },
      select: {
        id: true,
        memberId: true,
        leaveTypeId: true,
        startDate: true,
        days: true,
        status: true,
      },
    });

    if (!existing) {
      throw new NotFoundError('Leave request');
    }

    if (teamPeerIds && !teamPeerIds.includes(existing.memberId)) {
      throw new ForbiddenError('Cannot review leave requests outside your teams');
    }

    if (existing.memberId === approverMemberId && !hasHrManage) {
      throw new ForbiddenError('You cannot approve or reject your own leave request');
    }

    if (existing.status !== LEAVE_REQUEST_STATUSES.PENDING) {
      throw new BadRequestError(`Leave request has already been ${existing.status}`);
    }

    const year = Number(existing.startDate.slice(0, 4));
    const balance = await tx.leaveBalance.findUnique({
      where: {
        memberId_leaveTypeId_year: {
          memberId: existing.memberId,
          leaveTypeId: existing.leaveTypeId,
          year,
        },
      },
    });

    if (balance) {
      const nextPending = Math.max(0, roundLeaveDays(balance.pending - existing.days));
      await tx.leaveBalance.update({
        where: { id: balance.id },
        data:
          decision === 'approved'
            ? {
                pending: nextPending,
                used: roundLeaveDays(balance.used + existing.days),
              }
            : { pending: nextPending },
      });
    }

    return tx.leaveRequest.update({
      where: { id: existing.id },
      data: {
        status: decision,
        approverId: approverMemberId,
        reviewComment: comment ?? null,
        reviewedAt: new Date(),
      },
      include: leaveRequestInclude,
    });
  });

  const dto = toLeaveRequestDto(updated);
  await notifyLeaveReviewed({
    requesterName: dto.member.name,
    requesterEmail: dto.member.email,
    leaveTypeName: dto.leaveType.name,
    startDate: dto.startDate,
    endDate: dto.endDate,
    days: dto.days,
    status: decision,
    reviewerName: dto.approver?.name ?? 'HR Manager',
    comment: dto.reviewComment,
  });
  await dispatchMemberNotificationsSafe(workspaceId, [dto.member.memberId], {
    type: NOTIFICATION_TYPES.LEAVE_REVIEWED,
    title: `Leave request ${decision}: ${dto.leaveType.name}`,
    body: `${dto.approver?.name ?? 'HR Manager'} ${decision} your ${dto.days} day(s) ${dto.leaveType.name} request (${dto.startDate} to ${dto.endDate}).`,
    href: '/hr',
    actorName: dto.approver?.name ?? 'HR Manager',
    skipEmail: true,
  });

  return dto;
}

export async function approveLeaveRequest(
  workspaceId: string,
  requestId: string,
  approverMemberId: string,
  permissions: readonly Permission[],
  comment?: string,
): Promise<LeaveRequestDto> {
  return reviewLeaveRequest(
    workspaceId,
    requestId,
    approverMemberId,
    permissions,
    'approved',
    comment,
  );
}

export async function rejectLeaveRequest(
  workspaceId: string,
  requestId: string,
  approverMemberId: string,
  permissions: readonly Permission[],
  comment?: string,
): Promise<LeaveRequestDto> {
  return reviewLeaveRequest(
    workspaceId,
    requestId,
    approverMemberId,
    permissions,
    'rejected',
    comment,
  );
}

export async function cancelLeaveRequest(
  workspaceId: string,
  requestId: string,
  memberId: string,
): Promise<LeaveRequestDto> {
  const updated = await prisma.$transaction(async (tx) => {
    const existing = await tx.leaveRequest.findFirst({
      where: { id: requestId, workspaceId, deletedAt: null },
      select: {
        id: true,
        memberId: true,
        leaveTypeId: true,
        startDate: true,
        days: true,
        status: true,
      },
    });

    if (!existing) {
      throw new NotFoundError('Leave request');
    }

    if (existing.memberId !== memberId) {
      throw new ForbiddenError('You can only cancel your own leave requests');
    }

    if (
      existing.status !== LEAVE_REQUEST_STATUSES.PENDING &&
      existing.status !== LEAVE_REQUEST_STATUSES.APPROVED
    ) {
      throw new BadRequestError(`Cannot cancel a ${existing.status} leave request`);
    }

    const todayIso = new Date().toISOString().slice(0, 10);
    if (existing.status === LEAVE_REQUEST_STATUSES.APPROVED && existing.startDate <= todayIso) {
      throw new BadRequestError('Cannot cancel approved leave on or after its start date');
    }

    const year = Number(existing.startDate.slice(0, 4));
    const balance = await tx.leaveBalance.findUnique({
      where: {
        memberId_leaveTypeId_year: {
          memberId: existing.memberId,
          leaveTypeId: existing.leaveTypeId,
          year,
        },
      },
    });

    if (balance) {
      await tx.leaveBalance.update({
        where: { id: balance.id },
        data:
          existing.status === LEAVE_REQUEST_STATUSES.PENDING
            ? { pending: Math.max(0, roundLeaveDays(balance.pending - existing.days)) }
            : { used: Math.max(0, roundLeaveDays(balance.used - existing.days)) },
      });
    }

    return tx.leaveRequest.update({
      where: { id: existing.id },
      data: { status: LEAVE_REQUEST_STATUSES.CANCELLED },
      include: leaveRequestInclude,
    });
  });

  return toLeaveRequestDto(updated);
}

export async function listHolidays(
  workspaceId: string,
  query: ListHolidaysQuery = {},
): Promise<HolidayDto[]> {
  let datePrefix: string | undefined;
  if (query.year && query.month) {
    datePrefix = `${query.year}-${String(query.month).padStart(2, '0')}-`;
  } else if (query.year) {
    datePrefix = `${query.year}-`;
  }

  const rows = await prisma.holiday.findMany({
    where: {
      workspaceId,
      deletedAt: null,
      ...(datePrefix ? { date: { startsWith: datePrefix } } : {}),
      ...(query.region ? { OR: [{ isRegional: false }, { region: query.region }] } : {}),
    },
    orderBy: [{ date: 'asc' }, { name: 'asc' }],
  });

  return rows.map(toHolidayDto);
}

export async function createHoliday(
  workspaceId: string,
  input: CreateHolidayInput,
): Promise<HolidayDto> {
  const isRegional = Boolean(input.isRegional);
  if (isRegional && !input.region) {
    throw new BadRequestError('Region name is required for regional holidays');
  }

  const created = await prisma.holiday.create({
    data: {
      workspaceId,
      name: input.name,
      date: input.date,
      isRegional,
      region: isRegional ? (input.region ?? null) : null,
      description: input.description ?? null,
    },
  });

  return toHolidayDto(created);
}

export async function updateHoliday(
  workspaceId: string,
  holidayId: string,
  input: UpdateHolidayInput,
): Promise<HolidayDto> {
  const existing = await prisma.holiday.findFirst({
    where: { id: holidayId, workspaceId, deletedAt: null },
  });
  if (!existing) {
    throw new NotFoundError('Holiday');
  }

  const nextRegional = input.isRegional ?? existing.isRegional;
  const nextRegion =
    input.region !== undefined ? input.region : nextRegional ? existing.region : null;
  if (nextRegional && !nextRegion) {
    throw new BadRequestError('Region name is required for regional holidays');
  }

  const updated = await prisma.holiday.update({
    where: { id: existing.id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.date !== undefined ? { date: input.date } : {}),
      isRegional: nextRegional,
      region: nextRegional ? nextRegion : null,
      ...(input.description !== undefined ? { description: input.description } : {}),
    },
  });

  return toHolidayDto(updated);
}

export async function deleteHoliday(workspaceId: string, holidayId: string): Promise<void> {
  const existing = await prisma.holiday.findFirst({
    where: { id: holidayId, workspaceId, deletedAt: null },
    select: { id: true },
  });
  if (!existing) {
    throw new NotFoundError('Holiday');
  }

  await prisma.holiday.update({
    where: { id: existing.id },
    data: { deletedAt: new Date() },
  });
}
