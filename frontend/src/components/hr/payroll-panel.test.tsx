import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PAY_FREQUENCIES, type MemberDetailDto, type PayrollDto } from '../../shared';

vi.mock('@clerk/react', () => ({
  useAuth: () => ({ getToken: vi.fn().mockResolvedValue('test-token'), isSignedIn: true }),
}));

import { PayrollPanel } from './payroll-panel';

afterEach(() => {
  cleanup();
});

describe('PayrollPanel', () => {
  const samplePayroll: PayrollDto = {
    id: 'pay-1',
    workspaceId: 'ws-1',
    memberId: 'm-1',
    member: {
      memberId: 'm-1',
      userId: 'u-1',
      name: 'Sam Worker',
      email: 'sam@example.com',
      avatarUrl: null,
    },
    baseSalary: 6000,
    currency: 'USD',
    payFrequency: PAY_FREQUENCIES.MONTHLY,
    allowances: [{ label: 'Housing Stipend', amount: 800 }],
    deductions: [{ label: 'Income Tax', amount: 1100 }],
    netPay: 5700,
    bankLast4: '4242',
    effectiveDate: '2026-12-01',
    notes: 'Annual review adjustment',
    updatedById: 'm-admin',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  };

  const sampleMember: MemberDetailDto = {
    id: 'm-1',
    workspaceId: 'ws-1',
    userId: 'u-1',
    roleId: 'role-1',
    joinedAt: '2026-11-01T00:00:00.000Z',
    user: {
      id: 'u-1',
      clerkId: 'clerk-1',
      email: 'sam@example.com',
      firstName: 'Sam',
      lastName: 'Worker',
      avatarUrl: null,
      createdAt: '2026-11-01T00:00:00.000Z',
      updatedAt: '2026-11-01T00:00:00.000Z',
    },
    role: {
      id: 'role-1',
      workspaceId: 'ws-1',
      name: 'Employee',
      description: null,
      isSystem: true,
      permissions: [],
      createdAt: '2026-11-01T00:00:00.000Z',
      updatedAt: '2026-11-01T00:00:00.000Z',
    },
    teams: [],
  };

  it('displays read-only compensation breakdown and hides admin controls for standard employees', () => {
    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <PayrollPanel
          myPayroll={samplePayroll}
          isMyPayrollLoading={false}
          workspacePayrolls={[]}
          workspaceMembers={[sampleMember]}
          canManageHr={false}
        />
      </QueryClientProvider>,
    );

    expect(screen.getByText('My Compensation Summary (Read-Only)')).toBeInTheDocument();
    expect(screen.getByText('$6,000.00')).toBeInTheDocument();
    expect(screen.getByText('$5,700.00')).toBeInTheDocument();
    expect(screen.getByText('Housing Stipend')).toBeInTheDocument();
    expect(screen.getByText('+$800.00')).toBeInTheDocument();
    expect(screen.getByText('-$1,100.00')).toBeInTheDocument();
    expect(screen.getByText('Account •••• 4242')).toBeInTheDocument();
    expect(screen.queryByText('Admin Payroll Management')).not.toBeInTheDocument();
  });

  it('renders admin payroll management table when user has HR_MANAGE permission', () => {
    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <PayrollPanel
          myPayroll={samplePayroll}
          isMyPayrollLoading={false}
          workspacePayrolls={[samplePayroll]}
          workspaceMembers={[sampleMember]}
          canManageHr={true}
        />
      </QueryClientProvider>,
    );

    expect(screen.getByText('Admin Payroll Management')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Set Member Pay/i })).toBeInTheDocument();
    expect(screen.getByText('Sam Worker')).toBeInTheDocument();
  });
});
