import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ONBOARDING_STATUSES, type OnboardingChecklistDto } from '../../shared';

const { toggleMutateMock } = vi.hoisted(() => ({
  toggleMutateMock: vi.fn(),
}));

vi.mock('../../hooks/use-hr-suite', () => ({
  useToggleChecklistItemMutation: () => ({ mutate: toggleMutateMock, isPending: false }),
  useDeleteOnboardingTemplateMutation: () => ({ mutate: vi.fn(), isPending: false }),
  useCreateOnboardingTemplateMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useAssignOnboardingMutation: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

import { OnboardingPanel } from './onboarding-panel';

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('OnboardingPanel', () => {
  const sampleChecklist: OnboardingChecklistDto = {
    id: 'chk-1',
    workspaceId: 'ws-1',
    title: 'Engineering Ramp-Up',
    description: 'First week setup tasks',
    isTemplate: false,
    memberId: 'm-1',
    member: {
      memberId: 'm-1',
      userId: 'u-1',
      name: 'Jordan Hire',
      email: 'jordan@example.com',
      avatarUrl: null,
    },
    status: ONBOARDING_STATUSES.IN_PROGRESS,
    assignedById: 'm-hr',
    startDate: '2026-12-01',
    completedCount: 1,
    totalCount: 2,
    completionPercentage: 50,
    items: [
      {
        id: 'item-1',
        workspaceId: 'ws-1',
        checklistId: 'chk-1',
        title: 'Configure SSO & 2FA',
        description: null,
        category: 'IT',
        sortOrder: 0,
        dueDaysOffset: 1,
        isCompleted: true,
        completedAt: '2026-12-01T10:00:00.000Z',
        completedById: 'm-1',
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-01T10:00:00.000Z',
      },
      {
        id: 'item-2',
        workspaceId: 'ws-1',
        checklistId: 'chk-1',
        title: 'Attend security orientation',
        description: 'Review data privacy handbook',
        category: 'HR',
        sortOrder: 1,
        dueDaysOffset: 3,
        isCompleted: false,
        completedAt: null,
        completedById: null,
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-01T00:00:00.000Z',
      },
    ],
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
  };

  it('displays completion progress, toggles checklist item state, and shows admin template builder', () => {
    render(
      <OnboardingPanel
        checklists={[sampleChecklist]}
        isChecklistsLoading={false}
        templates={[
          {
            ...sampleChecklist,
            id: 'tpl-1',
            isTemplate: true,
            memberId: null,
            member: null,
            completedCount: 0,
            completionPercentage: 0,
            status: ONBOARDING_STATUSES.NOT_STARTED,
          },
        ]}
        members={[]}
        currentMemberId="m-1"
        canManageHr={true}
      />,
    );

    expect(screen.getByText('1 / 2 (50%)')).toBeInTheDocument();
    expect(screen.getByText('Onboarding Templates (1)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Create Template/i })).toBeInTheDocument();

    const checkboxes = screen.getAllByRole('checkbox');
    expect(checkboxes).toHaveLength(2);
    expect(checkboxes[0]).toBeChecked();
    expect(checkboxes[1]).not.toBeChecked();

    fireEvent.click(checkboxes[1] as HTMLInputElement);
    expect(toggleMutateMock).toHaveBeenCalledWith({
      itemId: 'item-2',
      isCompleted: true,
    });
  });
});
