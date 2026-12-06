import { LEAVE_REQUEST_STATUSES } from '../shared/index.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    googleCalendarConnection: {
      findUnique: vi.fn(),
      update: vi.fn(),
      upsert: vi.fn(),
      deleteMany: vi.fn(),
    },
    leaveRequest: {
      findMany: vi.fn(),
    },
    holiday: {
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
  buildCalendarIcsFeed,
  signCalendarOAuthState,
  syncGoogleCalendar,
  verifyCalendarOAuthState,
} from './google-calendar.service.js';

describe('google-calendar.service', () => {
  const workspaceId = '550e8400-e29b-41d4-a716-446655440000';
  const memberId = '550e8400-e29b-41d4-a716-446655440010';

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('signs and verifies HMAC-SHA256 OAuth state tokens and rejects tampered tokens', () => {
    const state = signCalendarOAuthState({
      workspaceId,
      memberId,
      ts: Date.now(),
    });
    const decoded = verifyCalendarOAuthState(state);
    expect(decoded.workspaceId).toBe(workspaceId);
    expect(decoded.memberId).toBe(memberId);

    expect(() => verifyCalendarOAuthState(`${state}tampered`)).toThrow();
  });

  it('generates RFC-5545 ICS calendar feed for approved leaves and holidays in preview mode', async () => {
    prismaMock.googleCalendarConnection.findUnique.mockResolvedValue(null);
    prismaMock.leaveRequest.findMany.mockResolvedValue([
      {
        id: 'leave-1',
        startDate: '2026-12-20',
        endDate: '2026-12-22',
        status: LEAVE_REQUEST_STATUSES.APPROVED,
        reason: 'Winter vacation',
        leaveType: { name: 'Annual Leave' },
      },
    ]);
    prismaMock.holiday.findMany.mockResolvedValue([
      {
        id: 'hol-1',
        name: 'New Year Day',
        date: '2027-01-01',
        isRegional: false,
        region: null,
        description: 'Public holiday',
      },
    ]);

    const result = await syncGoogleCalendar(workspaceId, memberId, {
      syncLeaves: true,
      syncHolidays: true,
    });

    expect(result.mode).toBe('ics_preview');
    expect(result.syncedEvents).toBe(2);
    expect(result.leavesSynced).toBe(1);
    expect(result.holidaysSynced).toBe(1);
    expect(result.icsContent).toContain('SUMMARY:Out of Office: Annual Leave');
    expect(result.icsContent).toContain('SUMMARY:Holiday: New Year Day');
    expect(result.icsContent).toContain('DTSTART;VALUE=DATE:20261220');
    expect(result.icsContent).toContain('DTEND;VALUE=DATE:20261223');

    const manualIcs = buildCalendarIcsFeed([]);
    expect(manualIcs).toContain('BEGIN:VCALENDAR');
    expect(manualIcs).toContain('END:VCALENDAR');
  });
});
