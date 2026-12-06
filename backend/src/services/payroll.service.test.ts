import { PAY_FREQUENCIES } from '../shared/index.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ForbiddenError, NotFoundError } from '../utils/errors.js';

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    member: {
      findFirst: vi.fn(),
    },
    payroll: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      upsert: vi.fn(),
    },
  },
}));

vi.mock('../lib/prisma.js', () => ({
  prisma: prismaMock,
  createTenantPrisma: vi.fn(),
  pingDatabase: vi.fn(),
}));

import { calculateNetPay, getMemberPayroll, upsertMemberPayroll } from './payroll.service.js';

describe('payroll calculation & service', () => {
  const workspaceId = '550e8400-e29b-41d4-a716-446655440000';
  const adminMemberId = '550e8400-e29b-41d4-a716-446655440010';
  const employeeMemberId = '550e8400-e29b-41d4-a716-446655440011';

  const makePayrollRow = (overrides: Record<string, unknown> = {}) => ({
    id: 'pay-1',
    workspaceId,
    memberId: employeeMemberId,
    baseSalary: 6000,
    currency: 'USD',
    payFrequency: PAY_FREQUENCIES.MONTHLY,
    allowances: [{ label: 'Housing', amount: 800 }],
    deductions: [{ label: 'Tax', amount: 1100 }],
    netPay: 5700,
    bankLast4: '4242',
    effectiveDate: '2026-12-01',
    notes: 'Q4 compensation adjustment',
    updatedById: adminMemberId,
    createdAt: new Date('2026-12-01T00:00:00.000Z'),
    updatedAt: new Date('2026-12-01T00:00:00.000Z'),
    member: {
      id: employeeMemberId,
      user: {
        id: 'u-emp',
        firstName: 'Sam',
        lastName: 'Employee',
        email: 'sam@example.com',
        avatarUrl: null,
      },
    },
    ...overrides,
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calculates net pay accurately and floors negative totals at zero', () => {
    expect(
      calculateNetPay(
        5000,
        [
          { label: 'Stipend', amount: 250.33 },
          { label: 'Bonus', amount: 100 },
        ],
        [{ label: 'Tax', amount: 950.11 }],
      ),
    ).toBe(4400.22);

    expect(calculateNetPay(1000, [], [{ label: 'Garnishment', amount: 1500 }])).toBe(0);
  });

  it('enforces self-only vs HR_MANAGE isolation when reading member payroll', async () => {
    prismaMock.payroll.findFirst.mockResolvedValue(makePayrollRow());

    const selfPayroll = await getMemberPayroll(
      workspaceId,
      employeeMemberId,
      employeeMemberId,
      false,
    );
    expect(selfPayroll?.netPay).toBe(5700);

    await expect(
      getMemberPayroll(workspaceId, employeeMemberId, adminMemberId, false),
    ).rejects.toThrow(ForbiddenError);

    const adminRead = await getMemberPayroll(workspaceId, adminMemberId, employeeMemberId, true);
    expect(adminRead?.memberId).toBe(employeeMemberId);
  });

  it('computes netPay server-side when upserting member compensation', async () => {
    prismaMock.member.findFirst.mockResolvedValueOnce(null);
    await expect(
      upsertMemberPayroll(workspaceId, adminMemberId, employeeMemberId, {
        baseSalary: 6000,
        effectiveDate: '2026-12-01',
      }),
    ).rejects.toThrow(NotFoundError);

    prismaMock.member.findFirst.mockResolvedValueOnce({ id: employeeMemberId });
    prismaMock.payroll.upsert.mockResolvedValueOnce(
      makePayrollRow({ currency: 'EUR', netPay: 5900 }),
    );

    const saved = await upsertMemberPayroll(workspaceId, adminMemberId, employeeMemberId, {
      baseSalary: 6000,
      currency: 'eur',
      payFrequency: PAY_FREQUENCIES.MONTHLY,
      allowances: [{ label: 'Housing', amount: 1000 }],
      deductions: [{ label: 'Tax', amount: 1100 }],
      bankLast4: '4242',
      effectiveDate: '2026-12-01',
    });

    const upsertCall = prismaMock.payroll.upsert.mock.calls[0]?.[0] as {
      create: { currency: string; netPay: number };
      update: { currency: string; netPay: number };
    };
    expect(upsertCall.create).toMatchObject({ currency: 'EUR', netPay: 5900 });
    expect(upsertCall.update).toMatchObject({ currency: 'EUR', netPay: 5900 });
    expect(saved.currency).toBe('EUR');
    expect(saved.netPay).toBe(5900);
  });
});
