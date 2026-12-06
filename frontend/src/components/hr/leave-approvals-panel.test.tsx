import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LEAVE_REQUEST_STATUSES, type LeaveRequestDto } from '../../shared';

vi.mock('@clerk/react', () => ({
  useAuth: () => ({ getToken: vi.fn().mockResolvedValue('test-token'), isSignedIn: true }),
}));

import { LeaveApprovalsPanel } from './leave-approvals-panel';

afterEach(() => {
  cleanup();
});

describe('LeaveApprovalsPanel', () => {
  const sampleRequest: LeaveRequestDto = {
    id: 'req-1',
    workspaceId: 'ws-1',
    memberId: 'm-emp',
    member: {
      memberId: 'm-emp',
      userId: 'u-emp',
      name: 'Eve Worker',
      email: 'eve@example.com',
      avatarUrl: null,
    },
    leaveTypeId: 'lt-1',
    leaveType: {
      id: 'lt-1',
      name: 'Annual Leave',
      code: 'ANNUAL',
      color: '#3b82f6',
      isPaid: true,
    },
    startDate: '2026-12-07',
    endDate: '2026-12-08',
    days: 2,
    isHalfDay: false,
    reason: 'Winter break travel',
    status: LEAVE_REQUEST_STATUSES.PENDING,
    approverId: null,
    approver: null,
    reviewComment: null,
    reviewedAt: null,
    createdAt: '2026-11-28T00:00:00.000Z',
    updatedAt: '2026-11-28T00:00:00.000Z',
  };

  it('displays approve and reject controls for eligible pending requests', () => {
    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <LeaveApprovalsPanel
          requests={[sampleRequest]}
          isLoading={false}
          currentMemberId="m-mgr"
          canApprove={true}
          canManageHr={false}
        />
      </QueryClientProvider>,
    );

    expect(screen.getByText('Eve Worker')).toBeInTheDocument();
    expect(screen.getByText('Winter break travel')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Approve' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Reject' })).toBeInTheDocument();
  });

  it('hides approval controls for own request when user lacks HR_MANAGE', () => {
    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <LeaveApprovalsPanel
          requests={[sampleRequest]}
          isLoading={false}
          currentMemberId="m-emp"
          canApprove={true}
          canManageHr={false}
        />
      </QueryClientProvider>,
    );

    expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument();
  });
});
