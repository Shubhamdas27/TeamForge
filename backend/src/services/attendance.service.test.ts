import { ATTENDANCE_STATUSES, PERMISSIONS } from '../shared/index.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ConflictError } from '../utils/errors.js';

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    workspace: {
      findFirst: vi.fn(),
    },
    attendance: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    teamMember: {
      findMany: vi.fn(),
    },
  },
}));

vi.mock('../lib/prisma.js', () => ({
  prisma: prismaMock,
  createTenantPrisma: vi.fn(),
  pingDatabase: vi.fn(),
}));

import {
  calculateElapsedMinutes,
  clockInAttendance,
  clockOutAttendance,
  formatWorkspaceDateIso,
  listAttendanceSummary,
} from './attendance.service.js';

describe('attendance helpers & service', () => {
  const workspaceId = '550e8400-e29b-41d4-a716-446655440000';
  const memberId = '550e8400-e29b-41d4-a716-446655440010';
  const todayIso = new Date().toISOString().slice(0, 10);

  const makeAttendanceRow = (overrides: Record<string, unknown> = {}) => ({
    id: 'att-1',
    workspaceId,
    memberId,
    date: todayIso,
    clockIn: new Date(Date.now() - 8 * 60 * 60_000),
    clockOut: null,
    totalMinutes: 0,
    status: ATTENDANCE_STATUSES.PRESENT,
    notes: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    member: {
      id: memberId,
      user: {
        id: 'u-1',
        firstName: 'Sam',
        lastName: 'Dev',
        email: 'sam@example.com',
        avatarUrl: null,
      },
    },
    ...overrides,
  });

  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.workspace.findFirst.mockResolvedValue({ timezone: 'UTC' });
  });

  it('calculates elapsed minutes and formats workspace dates cleanly', () => {
    const start = new Date('2026-11-28T09:00:00.000Z');
    const end = new Date('2026-11-28T17:30:00.000Z');
    expect(calculateElapsedMinutes(start, end)).toBe(510);
    expect(formatWorkspaceDateIso('UTC', start)).toBe('2026-11-28');
  });

  it('clockInAttendance records shift start and rejects duplicate clock-ins on the same day', async () => {
    prismaMock.attendance.findUnique.mockResolvedValueOnce(null);
    prismaMock.attendance.create.mockResolvedValue(makeAttendanceRow({ clockOut: null }));

    const created = await clockInAttendance(workspaceId, memberId, { notes: 'Starting work' });
    expect(created.status).toBe(ATTENDANCE_STATUSES.PRESENT);

    prismaMock.attendance.findUnique.mockResolvedValueOnce({ id: 'att-1', clockOut: null });
    await expect(clockInAttendance(workspaceId, memberId)).rejects.toThrow(ConflictError);
  });

  it('clockOutAttendance calculates worked minutes and flags short shifts as half_day', async () => {
    const twoHoursAgo = new Date(Date.now() - 120 * 60_000);
    prismaMock.attendance.findFirst.mockResolvedValue({
      id: 'att-1',
      clockIn: twoHoursAgo,
      clockOut: null,
      status: ATTENDANCE_STATUSES.PRESENT,
      notes: null,
    });
    prismaMock.attendance.update.mockResolvedValue(
      makeAttendanceRow({
        clockIn: twoHoursAgo,
        clockOut: new Date(),
        totalMinutes: 120,
        status: ATTENDANCE_STATUSES.HALF_DAY,
      }),
    );

    const updated = await clockOutAttendance(workspaceId, memberId, { notes: 'Doctor visit' });
    expect(updated.totalMinutes).toBe(120);
    expect(updated.status).toBe(ATTENDANCE_STATUSES.HALF_DAY);
  });

  it('listAttendanceSummary computes weekly and monthly hour totals', async () => {
    const completed = makeAttendanceRow({
      date: todayIso,
      clockOut: new Date(),
      totalMinutes: 480,
    });
    prismaMock.attendance.findMany.mockResolvedValue([completed]);
    prismaMock.attendance.findUnique.mockResolvedValue(completed);

    const summary = await listAttendanceSummary(workspaceId, memberId, [PERMISSIONS.HR_READ_SELF]);
    expect(summary.weeklyMinutes).toBe(480);
    expect(summary.monthlyMinutes).toBe(480);
    expect(summary.daysPresent).toBe(1);
  });
});
