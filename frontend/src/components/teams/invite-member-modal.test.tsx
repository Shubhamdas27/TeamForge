import { PERMISSIONS, type RoleWithCountDto } from '@/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { InviteMemberModal } from './invite-member-modal';

const { mutateAsyncMock } = vi.hoisted(() => ({
  mutateAsyncMock: vi.fn(),
}));

vi.mock('@/hooks', () => ({
  useInviteMemberMutation: () => ({
    mutateAsync: mutateAsyncMock,
    isPending: false,
  }),
}));

const SAMPLE_ROLES: RoleWithCountDto[] = [
  {
    id: '550e8400-e29b-41d4-a716-446655440010',
    workspaceId: '550e8400-e29b-41d4-a716-446655440000',
    name: 'member',
    description: 'Default member role',
    isSystem: true,
    permissions: [PERMISSIONS.WORKSPACE_READ],
    memberCount: 1,
    createdAt: '2026-11-28T00:00:00.000Z',
    updatedAt: '2026-11-28T00:00:00.000Z',
  },
];

describe('InviteMemberModal', () => {
  it('should submit normalized email and selected role', async () => {
    const user = userEvent.setup();
    const client = new QueryClient();
    mutateAsyncMock.mockResolvedValue({ kind: 'invite' });

    render(
      <QueryClientProvider client={client}>
        <InviteMemberModal open onClose={vi.fn()} roles={SAMPLE_ROLES} />
      </QueryClientProvider>,
    );

    await user.type(screen.getByLabelText('Email Address'), 'Teammate@Company.com');
    await user.click(screen.getByRole('button', { name: 'Send Invite' }));

    expect(mutateAsyncMock).toHaveBeenCalledWith({
      email: 'teammate@company.com',
      roleId: '550e8400-e29b-41d4-a716-446655440010',
    });
    expect(await screen.findByRole('status')).toHaveTextContent('Pending invite saved');
  });
});
