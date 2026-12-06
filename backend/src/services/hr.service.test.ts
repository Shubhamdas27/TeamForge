import { LEAVE_REQUEST_STATUSES, PERMISSIONS } from '../shared/index.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestError, ConflictError, ForbiddenError } from '../utils/errors.js';

const { prismaMock, emailMock } = vi.hoisted(() => ({
  prismaMock: {
    leaveType: {
      count: vi.fn(),
      createMany: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    leaveBalance: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      createMany: vi.fn(),
      update: vi.fn(),
      upsert: vi.fn(),
    },
    leaveRequest: {
      count: vi.fn(),
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    holiday: {
      findMany: vi.fn(),
    },
    teamMember: {
      findMany: vi.fn(),
    },
    member: {
      findMany: vi.fn(),
    },
    $transaction: vi.fn(),
  },
  emailMock: {
    notifyLeaveRequested: vi.fn().mockResolvedValue(undefined),
    notifyLeaveReviewed: vi.fn().mockResolvedValue(undefined),
  },
}));

vi.mock('../lib/prisma.js', () => ({
  prisma: prismaMock,
  createTenantPrisma: vi.fn(),
  pingDatabase: vi.fn(),
}));

vi.mock('./email.service.js', () => ({
  sendTransactionalEmail: vi.fn(),
  notifyLeaveRequested: emailMock.notifyLeaveRequested,
  notifyLeaveReviewed: emailMock.notifyLeaveReviewed,
}));

import { calculateWorkingDays } from './hr-scope.js';
import {
  approveLeaveRequest,
  cancelLeaveRequest,
  createLeaveRequest,
  rejectLeaveRequest,
} from './hr.service.js';

describe('leave day balance calculation helper', () => {
  it('excludes weekends and company-wide holidays from working business day totals', () => {
    // 2026-11-30 (Mon) through 2026-12-06 (Sun): 5 weekdays minus 1 holiday on Wed 2026-12-02 = 4 days
    const holidays = new Set(['2026-12-02']);
    expect(calculateWorkingDays('2026-11-30', '2026-12-06', holidays, false)).toBe(4);
  });

  it('supports single-day half-day requests and rejects pure weekend/holiday spans', () => {
    const holidays = new Set(['2026-12-25']);
    expect(calculateWorkingDays('2026-12-24', '2026-12-24', holidays, true)).toBe(0.5);
    expect(() => calculateWorkingDays('2026-12-25', '2026-12-27', holidays, false)).toThrow(
      BadRequestError,
    );
  });
});

describe('leave workflow and approval lifecycle', () => {
  const workspaceId = '550e8400-e29b-41d4-a716-446655440000';
  const employeeId = '550e8400-e29b-41d4-a716-446655440010';
  const managerId = '550e8400-e29b-41d4-a716-446655440011';
  const leaveTypeId = '550e8400-e29b-41d4-a716-446655440020';
  const requestId = '550e8400-e29b-41d4-a716-446655440030';

  const makeRequestRow = (overrides: Record<string, unknown> = {}) => ({
    id: requestId,
    workspaceId,
    memberId: employeeId,
    leaveTypeId,
    startDate: '2026-12-07',
    endDate: '2026-12-08',
    days: 2,
    isHalfDay: false,
    reason: 'Family trip',
    status: LEAVE_REQUEST_STATUSES.PENDING,
    approverId: null,
    reviewComment: null,
    reviewedAt: null,
    createdAt: new Date('2026-11-28T10:00:00.000Z'),
    updatedAt: new Date('2026-11-28T10:00:00.000Z'),
    member: {
      id: employeeId,
      user: {
        id: 'u-emp',
        firstName: 'Eve',
        lastName: 'Worker',
        email: 'eve@example.com',
        avatarUrl: null,
      },
    },
    approver: null,
    leaveType: {
      id: leaveTypeId,
      name: 'Annual Leave',
      code: 'ANNUAL',
      color: '#3b82f6',
      isPaid: true,
    },
    ...overrides,
  });

  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.$transaction.mockImplementation(
      async (callback: (tx: typeof prismaMock) => Promise<unknown>) => callback(prismaMock),
    );
  });

  it('createLeaveRequest deducts pending balance and notifies approvers', async () => {
    prismaMock.leaveType.findFirst.mockResolvedValue({
      id: leaveTypeId,
      name: 'Annual Leave',
      requiresApproval: true,
      defaultAllocation: 18,
    });
    prismaMock.holiday.findMany.mockResolvedValue([]);
    prismaMock.leaveRequest.findFirst.mockResolvedValue(null);
    prismaMock.leaveType.count.mockResolvedValue(1);
    prismaMock.leaveType.findMany.mockResolvedValue([{ id: leaveTypeId, defaultAllocation: 18 }]);
    prismaMock.leaveBalance.findMany.mockResolvedValue([{ memberId: employeeId, leaveTypeId }]);
    prismaMock.leaveBalance.findUnique.mockResolvedValue({
      id: 'bal-1',
      allocated: 18,
      used: 2,
      pending: 0,
    });
    prismaMock.leaveBalance.update.mockResolvedValue({});
    prismaMock.leaveRequest.create.mockResolvedValue(makeRequestRow());
    prismaMock.teamMember.findMany.mockResolvedValue([]);
    prismaMock.member.findMany.mockResolvedValue([
      {
        id: managerId,
        user: { email: 'manager@example.com' },
        role: { permissions: [PERMISSIONS.HR_APPROVE_LEAVE, PERMISSIONS.HR_READ_ALL] },
      },
    ]);

    const result = await createLeaveRequest(workspaceId, employeeId, {
      leaveTypeId,
      startDate: '2026-12-07',
      endDate: '2026-12-08',
      reason: 'Family trip',
    });

    expect(result.days).toBe(2);
    expect(prismaMock.leaveBalance.update).toHaveBeenCalledWith({
      where: { id: 'bal-1' },
      data: { pending: 2 },
    });
    expect(emailMock.notifyLeaveRequested).toHaveBeenCalledWith(
      expect.objectContaining({
        approverEmails: ['manager@example.com'],
        days: 2,
      }),
    );
  });

  it('createLeaveRequest rejects overlapping requests and insufficient balances', async () => {
    prismaMock.leaveType.findFirst.mockResolvedValue({
      id: leaveTypeId,
      name: 'Annual Leave',
      requiresApproval: true,
    });
    prismaMock.holiday.findMany.mockResolvedValue([]);
    prismaMock.leaveRequest.findFirst.mockResolvedValueOnce({ id: 'existing-req' });

    await expect(
      createLeaveRequest(workspaceId, employeeId, {
        leaveTypeId,
        startDate: '2026-12-07',
        endDate: '2026-12-08',
        reason: 'Overlap',
      }),
    ).rejects.toThrow(ConflictError);

    prismaMock.leaveRequest.findFirst.mockResolvedValueOnce(null);
    prismaMock.leaveType.count.mockResolvedValue(1);
    prismaMock.leaveType.findMany.mockResolvedValue([{ id: leaveTypeId, defaultAllocation: 5 }]);
    prismaMock.leaveBalance.findMany.mockResolvedValue([{ memberId: employeeId, leaveTypeId }]);
    prismaMock.leaveBalance.findUnique.mockResolvedValue({
      id: 'bal-1',
      allocated: 5,
      used: 4,
      pending: 0,
    });

    await expect(
      createLeaveRequest(workspaceId, employeeId, {
        leaveTypeId,
        startDate: '2026-12-07',
        endDate: '2026-12-08',
        reason: 'Too many days',
      }),
    ).rejects.toThrow(BadRequestError);
  });

  it('approveLeaveRequest converts pending days to used and notifies employee', async () => {
    prismaMock.leaveRequest.findFirst.mockResolvedValue({
      id: requestId,
      memberId: employeeId,
      leaveTypeId,
      startDate: '2026-12-07',
      days: 2,
      status: LEAVE_REQUEST_STATUSES.PENDING,
    });
    prismaMock.leaveBalance.findUnique.mockResolvedValue({
      id: 'bal-1',
      allocated: 18,
      used: 1,
      pending: 2,
    });
    prismaMock.leaveBalance.update.mockResolvedValue({});
    prismaMock.leaveRequest.update.mockResolvedValue(
      makeRequestRow({
        status: LEAVE_REQUEST_STATUSES.APPROVED,
        approverId: managerId,
        reviewComment: 'Approved, enjoy!',
        approver: {
          id: managerId,
          user: {
            id: 'u-mgr',
            firstName: 'Max',
            lastName: 'Manager',
            email: 'manager@example.com',
            avatarUrl: null,
          },
        },
      }),
    );

    const updated = await approveLeaveRequest(
      workspaceId,
      requestId,
      managerId,
      [PERMISSIONS.HR_APPROVE_LEAVE, PERMISSIONS.HR_READ_ALL],
      'Approved, enjoy!',
    );

    expect(updated.status).toBe(LEAVE_REQUEST_STATUSES.APPROVED);
    expect(prismaMock.leaveBalance.update).toHaveBeenCalledWith({
      where: { id: 'bal-1' },
      data: { pending: 0, used: 3 },
    });
    expect(emailMock.notifyLeaveReviewed).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'approved',
        requesterEmail: 'eve@example.com',
      }),
    );
  });

  it('rejectLeaveRequest releases pending balance without incrementing used days', async () => {
    prismaMock.leaveRequest.findFirst.mockResolvedValue({
      id: requestId,
      memberId: employeeId,
      leaveTypeId,
      startDate: '2026-12-07',
      days: 2,
      status: LEAVE_REQUEST_STATUSES.PENDING,
    });
    prismaMock.leaveBalance.findUnique.mockResolvedValue({
      id: 'bal-1',
      allocated: 18,
      used: 1,
      pending: 2,
    });
    prismaMock.leaveBalance.update.mockResolvedValue({});
    prismaMock.leaveRequest.update.mockResolvedValue(
      makeRequestRow({ status: LEAVE_REQUEST_STATUSES.REJECTED, approverId: managerId }),
    );

    const updated = await rejectLeaveRequest(workspaceId, requestId, managerId, [
      PERMISSIONS.HR_APPROVE_LEAVE,
      PERMISSIONS.HR_READ_ALL,
    ]);

    expect(updated.status).toBe(LEAVE_REQUEST_STATUSES.REJECTED);
    expect(prismaMock.leaveBalance.update).toHaveBeenCalledWith({
      where: { id: 'bal-1' },
      data: { pending: 0 },
    });
  });

  it('blocks non-admin managers from self-approving their own request and allows employee cancel', async () => {
    prismaMock.leaveRequest.findFirst.mockResolvedValue({
      id: requestId,
      memberId: managerId,
      leaveTypeId,
      startDate: '2026-12-07',
      days: 2,
      status: LEAVE_REQUEST_STATUSES.PENDING,
    });

    await expect(
      approveLeaveRequest(workspaceId, requestId, managerId, [
        PERMISSIONS.HR_APPROVE_LEAVE,
        PERMISSIONS.HR_READ_ALL,
      ]),
    ).rejects.toThrow(ForbiddenError);

    prismaMock.leaveRequest.findFirst.mockResolvedValue({
      id: requestId,
      memberId: employeeId,
      leaveTypeId,
      startDate: '2026-12-07',
      days: 2,
      status: LEAVE_REQUEST_STATUSES.PENDING,
    });
    prismaMock.leaveBalance.findUnique.mockResolvedValue({
      id: 'bal-1',
      allocated: 18,
      used: 0,
      pending: 2,
    });
    prismaMock.leaveBalance.update.mockResolvedValue({});
    prismaMock.leaveRequest.update.mockResolvedValue(
      makeRequestRow({ status: LEAVE_REQUEST_STATUSES.CANCELLED }),
    );

    const cancelled = await cancelLeaveRequest(workspaceId, requestId, employeeId);
    expect(cancelled.status).toBe(LEAVE_REQUEST_STATUSES.CANCELLED);
    expect(prismaMock.leaveBalance.update).toHaveBeenCalledWith({
      where: { id: 'bal-1' },
      data: { pending: 0 },
    });
  });
});
