import {
  ATTENDANCE_STATUSES,
  type AttendanceActionInput,
  type AttendanceDto,
  type AttendanceStatus,
  type AttendanceSummaryDto,
  type ListAttendanceQuery,
  type Permission,
} from '../shared/index.js';
import { prisma } from '../lib/prisma.js';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/errors.js';
import { hrPersonInclude, resolveVisibleHrMemberIds, toHrPersonDto } from './hr-scope.js';

export function formatWorkspaceDateIso(timezone = 'UTC', referenceDate = new Date()): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: timezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(referenceDate);
  } catch {
    return referenceDate.toISOString().slice(0, 10);
  }
}

export function calculateElapsedMinutes(clockIn: Date, clockOut: Date): number {
  return Math.max(0, Math.round((clockOut.getTime() - clockIn.getTime()) / 60_000));
}

function getDateDaysAgoIso(todayIso: string, daysAgo: number): string {
  const [year = 2000, month = 1, day = 1] = todayIso.split('-').map(Number);
  const utc = Date.UTC(year, month - 1, day) - daysAgo * 86_400_000;
  return new Date(utc).toISOString().slice(0, 10);
}

function getMondayStartIso(todayIso: string): string {
  const [year = 2000, month = 1, day = 1] = todayIso.split('-').map(Number);
  const dt = new Date(Date.UTC(year, month - 1, day));
  const dayOfWeek = dt.getUTCDay();
  const offset = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
  return getDateDaysAgoIso(todayIso, offset);
}

function toAttendanceDto(row: {
  id: string;
  workspaceId: string;
  memberId: string;
  date: string;
  clockIn: Date;
  clockOut: Date | null;
  totalMinutes: number;
  status: string;
  notes: string | null;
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
}): AttendanceDto {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    memberId: row.memberId,
    member: toHrPersonDto(row.member),
    date: row.date,
    clockIn: row.clockIn.toISOString(),
    clockOut: row.clockOut ? row.clockOut.toISOString() : null,
    totalMinutes: row.totalMinutes,
    status: row.status as AttendanceStatus,
    notes: row.notes,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

async function getWorkspaceTodayIso(workspaceId: string): Promise<string> {
  const workspace = await prisma.workspace.findFirst({
    where: { id: workspaceId, deletedAt: null },
    select: { timezone: true },
  });
  return formatWorkspaceDateIso(workspace?.timezone ?? 'UTC');
}

export async function clockInAttendance(
  workspaceId: string,
  memberId: string,
  input: AttendanceActionInput = {},
): Promise<AttendanceDto> {
  const todayIso = await getWorkspaceTodayIso(workspaceId);
  const existing = await prisma.attendance.findUnique({
    where: {
      workspaceId_memberId_date: {
        workspaceId,
        memberId,
        date: todayIso,
      },
    },
    select: { id: true, clockOut: true },
  });

  if (existing) {
    throw new ConflictError(
      existing.clockOut
        ? 'You have already completed attendance for today'
        : 'You are already clocked in for today',
    );
  }

  const created = await prisma.attendance.create({
    data: {
      workspaceId,
      memberId,
      date: todayIso,
      clockIn: new Date(),
      status: ATTENDANCE_STATUSES.PRESENT,
      notes: input.notes ?? null,
    },
    include: { member: { include: hrPersonInclude } },
  });

  return toAttendanceDto(created);
}

export async function clockOutAttendance(
  workspaceId: string,
  memberId: string,
  input: AttendanceActionInput = {},
): Promise<AttendanceDto> {
  const todayIso = await getWorkspaceTodayIso(workspaceId);
  const existing = await prisma.attendance.findFirst({
    where: {
      workspaceId,
      memberId,
      date: todayIso,
    },
  });

  if (!existing) {
    throw new NotFoundError('Today attendance session');
  }
  if (existing.clockOut) {
    throw new BadRequestError('You have already clocked out today');
  }

  const now = new Date();
  const totalMinutes = calculateElapsedMinutes(existing.clockIn, now);
  const status = totalMinutes < 240 ? ATTENDANCE_STATUSES.HALF_DAY : existing.status;
  const combinedNotes = input.notes
    ? existing.notes
      ? `${existing.notes} | ${input.notes}`
      : input.notes
    : existing.notes;

  const updated = await prisma.attendance.update({
    where: { id: existing.id },
    data: {
      clockOut: now,
      totalMinutes,
      status,
      notes: combinedNotes,
    },
    include: { member: { include: hrPersonInclude } },
  });

  return toAttendanceDto(updated);
}

export async function listAttendanceSummary(
  workspaceId: string,
  actorMemberId: string,
  permissions: readonly Permission[],
  query: ListAttendanceQuery = {},
): Promise<AttendanceSummaryDto> {
  const todayIso = await getWorkspaceTodayIso(workspaceId);
  const weekStartIso = getMondayStartIso(todayIso);
  const monthPrefix = todayIso.slice(0, 7);
  const startDate = query.startDate ?? getDateDaysAgoIso(todayIso, 30);
  const endDate = query.endDate ?? todayIso;

  const visibleIds = await resolveVisibleHrMemberIds(
    workspaceId,
    actorMemberId,
    permissions,
    query.scope,
    query.memberId,
  );

  const [records, todayRow] = await Promise.all([
    prisma.attendance.findMany({
      where: {
        workspaceId,
        date: { gte: startDate, lte: endDate },
        ...(visibleIds ? { memberId: { in: visibleIds } } : {}),
      },
      include: { member: { include: hrPersonInclude } },
      orderBy: [{ date: 'desc' }, { clockIn: 'desc' }],
    }),
    prisma.attendance.findUnique({
      where: {
        workspaceId_memberId_date: {
          workspaceId,
          memberId: actorMemberId,
          date: todayIso,
        },
      },
      include: { member: { include: hrPersonInclude } },
    }),
  ]);

  const dtos = records.map(toAttendanceDto);
  let weeklyMinutes = 0;
  let monthlyMinutes = 0;
  let daysPresent = 0;

  const selfSummaryRecords =
    query.scope === 'all' || query.scope === 'team'
      ? dtos.filter((rec) => rec.memberId === (query.memberId ?? actorMemberId))
      : dtos;

  for (const rec of selfSummaryRecords) {
    const minutes = rec.clockOut
      ? rec.totalMinutes
      : rec.date === todayIso
        ? calculateElapsedMinutes(new Date(rec.clockIn), new Date())
        : 0;
    if (rec.date >= weekStartIso && rec.date <= todayIso) {
      weeklyMinutes += minutes;
    }
    if (rec.date.startsWith(monthPrefix)) {
      monthlyMinutes += minutes;
      daysPresent += 1;
    }
  }

  return {
    records: dtos,
    today: todayRow ? toAttendanceDto(todayRow) : null,
    weeklyMinutes,
    monthlyMinutes,
    daysPresent,
  };
}
