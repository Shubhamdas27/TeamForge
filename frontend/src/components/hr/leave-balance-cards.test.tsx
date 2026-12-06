import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { LeaveBalanceDto } from '../../shared';
import { LeaveBalanceCards } from './leave-balance-cards';

afterEach(() => {
  cleanup();
});

describe('LeaveBalanceCards', () => {
  it('renders allocated, used, pending, and remaining leave counts', () => {
    const balances: LeaveBalanceDto[] = [
      {
        id: 'b-1',
        workspaceId: 'ws-1',
        memberId: 'm-1',
        memberName: 'Alice Dev',
        leaveTypeId: 'lt-1',
        leaveTypeName: 'Annual Leave',
        leaveTypeCode: 'ANNUAL',
        leaveTypeColor: '#3b82f6',
        year: 2026,
        allocated: 18,
        used: 3,
        pending: 2,
        remaining: 13,
        updatedAt: '2026-11-28T00:00:00.000Z',
      },
    ];

    render(<LeaveBalanceCards balances={balances} isLoading={false} />);

    expect(screen.getByText('Annual Leave')).toBeInTheDocument();
    expect(screen.getByText('13')).toBeInTheDocument();
    expect(screen.getByText('of 18 days remaining')).toBeInTheDocument();
    expect(screen.getByText('Used: 3')).toBeInTheDocument();
    expect(screen.getByText('Pending: 2')).toBeInTheDocument();
  });
});
