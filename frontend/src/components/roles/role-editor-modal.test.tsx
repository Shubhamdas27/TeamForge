import { PERMISSIONS } from '@/shared';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RoleEditorModal } from './role-editor-modal';

const { createMutateMock, updateMutateMock } = vi.hoisted(() => ({
  createMutateMock: vi.fn(),
  updateMutateMock: vi.fn(),
}));

vi.mock('@/hooks', () => ({
  useCreateRoleMutation: () => ({
    mutateAsync: createMutateMock,
    isPending: false,
  }),
  useUpdateRoleMutation: () => ({
    mutateAsync: updateMutateMock,
    isPending: false,
  }),
}));

describe('RoleEditorModal', () => {
  it('should allow selecting permissions and creating a custom role', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    createMutateMock.mockResolvedValue({ id: 'role-1' });

    render(
      <QueryClientProvider client={new QueryClient()}>
        <RoleEditorModal open onClose={onClose} />
      </QueryClientProvider>,
    );

    await user.type(screen.getByLabelText('Role Name'), 'Team Lead');
    await user.click(screen.getByLabelText(/View teams/i));
    await user.click(screen.getByRole('button', { name: 'Create Role' }));

    expect(createMutateMock).toHaveBeenCalledWith({
      name: 'Team Lead',
      description: undefined,
      permissions: [PERMISSIONS.TEAMS_READ],
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
