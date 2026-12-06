import {
  PAY_FREQUENCIES,
  type PayFrequency,
  type PayrollDto,
  type PayrollLineItemDto,
  type UpsertPayrollInput,
} from '../shared/index.js';
import { prisma } from '../lib/prisma.js';
import { ForbiddenError, NotFoundError } from '../utils/errors.js';
import { hrPersonInclude, toHrPersonDto } from './hr-scope.js';

export function calculateNetPay(
  baseSalary: number,
  allowances: readonly PayrollLineItemDto[],
  deductions: readonly PayrollLineItemDto[],
): number {
  const totalAllowances = allowances.reduce((sum, item) => sum + item.amount, 0);
  const totalDeductions = deductions.reduce((sum, item) => sum + item.amount, 0);
  const net = baseSalary + totalAllowances - totalDeductions;
  return Math.max(0, Math.round(net * 100) / 100);
}

function parseLineItems(raw: unknown): PayrollLineItemDto[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.filter(
    (item): item is PayrollLineItemDto =>
      typeof item === 'object' &&
      item !== null &&
      typeof (item as { label?: unknown }).label === 'string' &&
      typeof (item as { amount?: unknown }).amount === 'number',
  );
}

function toPayrollDto(row: {
  id: string;
  workspaceId: string;
  memberId: string;
  baseSalary: number;
  currency: string;
  payFrequency: string;
  allowances: unknown;
  deductions: unknown;
  netPay: number;
  bankLast4: string | null;
  effectiveDate: string;
  notes: string | null;
  updatedById: string | null;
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
}): PayrollDto {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    memberId: row.memberId,
    member: toHrPersonDto(row.member),
    baseSalary: row.baseSalary,
    currency: row.currency,
    payFrequency: row.payFrequency as PayFrequency,
    allowances: parseLineItems(row.allowances),
    deductions: parseLineItems(row.deductions),
    netPay: row.netPay,
    bankLast4: row.bankLast4,
    effectiveDate: row.effectiveDate,
    notes: row.notes,
    updatedById: row.updatedById,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function getMemberPayroll(
  workspaceId: string,
  requesterMemberId: string,
  targetMemberId: string,
  hasHrManage: boolean,
): Promise<PayrollDto | null> {
  if (requesterMemberId !== targetMemberId && !hasHrManage) {
    throw new ForbiddenError('Insufficient permission to view another member payroll record');
  }

  const row = await prisma.payroll.findFirst({
    where: {
      workspaceId,
      memberId: targetMemberId,
      deletedAt: null,
    },
    include: { member: { include: hrPersonInclude } },
  });

  return row ? toPayrollDto(row) : null;
}

export async function listWorkspacePayrolls(workspaceId: string): Promise<PayrollDto[]> {
  const rows = await prisma.payroll.findMany({
    where: {
      workspaceId,
      deletedAt: null,
      member: { deletedAt: null },
    },
    include: { member: { include: hrPersonInclude } },
    orderBy: [{ updatedAt: 'desc' }],
  });

  return rows.map(toPayrollDto);
}

export async function upsertMemberPayroll(
  workspaceId: string,
  updaterMemberId: string,
  targetMemberId: string,
  input: UpsertPayrollInput,
): Promise<PayrollDto> {
  const targetMember = await prisma.member.findFirst({
    where: { id: targetMemberId, workspaceId, deletedAt: null },
    select: { id: true },
  });
  if (!targetMember) {
    throw new NotFoundError('Workspace member');
  }

  const allowances = input.allowances ?? [];
  const deductions = input.deductions ?? [];
  const netPay = calculateNetPay(input.baseSalary, allowances, deductions);
  const currency = (input.currency ?? 'USD').toUpperCase();
  const payFrequency = input.payFrequency ?? PAY_FREQUENCIES.MONTHLY;

  const saved = await prisma.payroll.upsert({
    where: {
      workspaceId_memberId: {
        workspaceId,
        memberId: targetMemberId,
      },
    },
    update: {
      baseSalary: input.baseSalary,
      currency,
      payFrequency,
      allowances,
      deductions,
      netPay,
      bankLast4: input.bankLast4 ?? null,
      effectiveDate: input.effectiveDate,
      notes: input.notes ?? null,
      updatedById: updaterMemberId,
      deletedAt: null,
    },
    create: {
      workspaceId,
      memberId: targetMemberId,
      baseSalary: input.baseSalary,
      currency,
      payFrequency,
      allowances,
      deductions,
      netPay,
      bankLast4: input.bankLast4 ?? null,
      effectiveDate: input.effectiveDate,
      notes: input.notes ?? null,
      updatedById: updaterMemberId,
    },
    include: { member: { include: hrPersonInclude } },
  });

  return toPayrollDto(saved);
}
