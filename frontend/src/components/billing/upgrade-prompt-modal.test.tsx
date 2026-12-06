import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BILLING_RESOURCES, PERMISSIONS, WORKSPACE_PLANS } from '@/shared';
import { useBillingStore } from '@/stores';

vi.mock('@/constants', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    isClerkConfigured: () => true,
  };
});

vi.mock('@/hooks', () => ({
  hasPermission: (perms: readonly string[] | undefined, target: string) =>
    Boolean(perms?.includes(target)),
  useCurrentMemberQuery: () => ({
    data: {
      permissions: [PERMISSIONS.WORKSPACE_BILLING],
    },
  }),
}));

import { UpgradePromptModal } from './upgrade-prompt-modal';

beforeEach(() => {
  useBillingStore.getState().closeUpgradePrompt();
});

afterEach(() => {
  cleanup();
});

describe('UpgradePromptModal', () => {
  it('opens when a plan quota limit is triggered and dismisses on click', () => {
    useBillingStore.getState().openUpgradePrompt('Free plan allows up to 25 CRM leads.', {
      resource: BILLING_RESOURCES.LEADS,
      currentUsage: 25,
      limit: 25,
      currentPlan: WORKSPACE_PLANS.FREE,
      recommendedPlan: WORKSPACE_PLANS.PRO,
    });

    render(
      <MemoryRouter>
        <UpgradePromptModal />
      </MemoryRouter>,
    );

    expect(screen.getByText('Plan Limit Reached')).toBeInTheDocument();
    expect(screen.getByText('Free plan allows up to 25 CRM leads.')).toBeInTheDocument();
    expect(screen.getByText('CRM Leads: 25 / 25')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /View Plans & Upgrade/i })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(useBillingStore.getState().upgradeModalOpen).toBe(false);
  });
});
