import { PERMISSIONS, type HrPersonDto, type Permission } from '../shared/index.js';
import { prisma } from '../lib/prisma.js';
import { BadRequestError, ForbiddenError } from '../utils/errors.js';
import { formatDbUserName } from './channel.service.js';

export function roundLeaveDays(value: number): number {
  return Math.round(value * 2) / 2;
}

export function calculateWorkingDays(
  startDateIso: string,
  endDateIso: string,
  holidayDates: ReadonlySet<string>,
  isHalfDay = false,
): number {
  if (endDateIso < startDateIso) {
    throw new BadRequestError('End date must be on or after start date');
  }

  if (isHalfDay) {
    if (startDateIso !== endDateIso) {
      throw new BadRequestError('Half-day leave requests must start and end on the same date');
    }
    const count = countWorkingDaysRange(startDateIso, startDateIso, holidayDates);
    if (count === 0) {
      throw new BadRequestError('Selected date falls on a weekend or company holiday');
    }
    return 0.5;
  }

  const workingDays = countWorkingDaysRange(startDateIso, endDateIso, holidayDates);
  if (workingDays <= 0) {
    throw new BadRequestError('Selected date range contains no working business days');
  }

  return workingDays;
}

function parseUtcDate(isoDate: string): number {
  const parts = isoDate.split('-').map((segment) => Number(segment));
  const year = parts[0] ?? 2000;
  const month = parts[1] ?? 1;
  const day = parts[2] ?? 1;
  return Date.UTC(year, month - 1, day);
}

function formatUtcIsoDate(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

function countWorkingDaysRange(
  startDateIso: string,
  endDateIso: string,
  holidayDates: ReadonlySet<string>,
): number {
  const startMs = parseUtcDate(startDateIso);
  const endMs = parseUtcDate(endDateIso);
  const oneDayMs = 86_400_000;
  let total = 0;

  for (let currentMs = startMs; currentMs <= endMs; currentMs += oneDayMs) {
    const dayOfWeek = new Date(currentMs).getUTCDay();
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      continue;
    }
    const iso = formatUtcIsoDate(currentMs);
    if (holidayDates.has(iso)) {
      continue;
    }
    total += 1;
  }

  return total;
}

export const hrPersonInclude = {
  user: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      email: true,
      avatarUrl: true,
    },
  },
} as const;

export function toHrPersonDto(row: {
  id: string;
  user: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    email: string;
    avatarUrl: string | null;
  };
}): HrPersonDto {
  return {
    memberId: row.id,
    userId: row.user.id,
    name: formatDbUserName(row.user),
    email: row.user.email,
    avatarUrl: row.user.avatarUrl,
  };
}

export async function getTeamPeerMemberIds(
  workspaceId: string,
  actorMemberId: string,
): Promise<string[]> {
  const memberships = await prisma.teamMember.findMany({
    where: {
      workspaceId,
      memberId: actorMemberId,
      team: { deletedAt: null },
    },
    select: { teamId: true },
  });

  if (memberships.length === 0) {
    return [actorMemberId];
  }

  const teamMembers = await prisma.teamMember.findMany({
    where: {
      workspaceId,
      teamId: { in: memberships.map((item) => item.teamId) },
      member: { deletedAt: null },
    },
    select: { memberId: true },
  });

  return Array.from(new Set([actorMemberId, ...teamMembers.map((item) => item.memberId)]));
}

/**
 * Returns `null` when all workspace members are visible, or an allowlisted member ID array.
 */
export async function resolveVisibleHrMemberIds(
  workspaceId: string,
  actorMemberId: string,
  permissions: readonly Permission[],
  requestedScope?: 'self' | 'team' | 'all',
  requestedMemberId?: string,
): Promise<string[] | null> {
  const canReadAll =
    permissions.includes(PERMISSIONS.HR_READ_ALL) || permissions.includes(PERMISSIONS.HR_MANAGE);
  const canReadTeam =
    permissions.includes(PERMISSIONS.HR_READ_TEAM) ||
    permissions.includes(PERMISSIONS.HR_APPROVE_LEAVE);

  if (requestedScope === 'self') {
    if (requestedMemberId && requestedMemberId !== actorMemberId) {
      throw new ForbiddenError('Cannot access another member under self scope');
    }
    return [actorMemberId];
  }

  if (canReadAll && requestedScope !== 'team') {
    return requestedMemberId ? [requestedMemberId] : null;
  }

  if (canReadTeam) {
    const peerIds = await getTeamPeerMemberIds(workspaceId, actorMemberId);
    if (requestedMemberId) {
      if (!peerIds.includes(requestedMemberId)) {
        throw new ForbiddenError('Cannot access HR records outside your teams');
      }
      return [requestedMemberId];
    }
    return peerIds;
  }

  if (requestedMemberId && requestedMemberId !== actorMemberId) {
    throw new ForbiddenError('Insufficient permission to view another member HR records');
  }

  return [actorMemberId];
}
