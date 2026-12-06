import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_BILLING_PLANS,
  PERMISSIONS,
  SUBSCRIPTION_STATUSES,
  WORKSPACE_PLANS,
  type WorkspaceSubscriptionDto,
} from '@/shared';

const { mutateCheckoutMock, mutatePortalMock } = vi.hoisted(() => ({
  mutateCheckoutMock: vi.fn(),
  mutatePortalMock: vi.fn(),
}));

const PLANS = DEFAULT_BILLING_PLANS.map((plan, idx) => ({
  id: `plan-${idx}`,
  slug: plan.slug,
  name: plan.name,
  description: plan.description,
  monthlyPriceCents: plan.monthlyPriceCents,
  maxMembers: plan.maxMembers,
  maxChannels: plan.maxChannels,
  maxLeads: plan.maxLeads,
  maxPages: plan.maxPages,
  features: [...plan.features],
  sortOrder: plan.sortOrder,
}));

const SUBSCRIPTION_FIXTURE: WorkspaceSubscriptionDto = {
  id: 'sub-1',
  workspaceId: 'ws-1',
  plan: PLANS[0] ?? {
    id: 'plan-0',
    slug: WORKSPACE_PLANS.FREE,
    name: 'Free',
    description: 'Free tier',
    monthlyPriceCents: 0,
    maxMembers: 5,
    maxChannels: 10,
    maxLeads: 25,
    maxPages: 15,
    features: [],
    sortOrder: 0,
  },
  status: SUBSCRIPTION_STATUSES.ACTIVE,
  stripeConfigured: false,
  stripeCustomerId: null,
  stripeSubscriptionId: null,
  currentPeriodStart: '2026-12-01T00:00:00.000Z',
  currentPeriodEnd: '2026-12-31T00:00:00.000Z',
  cancelAtPeriodEnd: false,
  latestInvoiceUrl: null,
  invoices: [
    {
      id: 'inv-1',
      amountPaidCents: 2900,
      currency: 'usd',
      status: 'paid',
      invoiceUrl: 'https://invoice.stripe.com/inv-1',
      paidAt: '2026-12-01T00:00:00.000Z',
    },
  ],
  usage: {
    members: 4,
    channels: 6,
    leads: 20,
    pages: 8,
  },
  availablePlans: PLANS,
};

vi.mock('@/hooks', () => ({
  hasPermission: (perms: readonly string[] | undefined, target: string) =>
    Boolean(perms?.includes(target)),
  useCurrentMemberQuery: () => ({
    data: {
      permissions: [PERMISSIONS.WORKSPACE_BILLING, PERMISSIONS.WORKSPACE_READ],
    },
  }),
  useWorkspaceSubscriptionQuery: () => ({
    data: SUBSCRIPTION_FIXTURE,
    isLoading: false,
  }),
  useCreateCheckoutMutation: () => ({
    mutateAsync: mutateCheckoutMock,
  }),
  useCreateBillingPortalMutation: () => ({
    isPending: false,
    mutateAsync: mutatePortalMock,
  }),
}));

import { BillingSettingsPanel } from './billing-settings-panel';

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe('BillingSettingsPanel', () => {
  it('renders subscription quotas, handles demo upgrade checkout, and displays invoice history', async () => {
    mutateCheckoutMock.mockResolvedValueOnce({
      checkoutUrl: null,
      sessionId: null,
      mode: 'demo_upgraded',
      planSlug: WORKSPACE_PLANS.PRO,
    });

    render(
      <MemoryRouter>
        <BillingSettingsPanel />
      </MemoryRouter>,
    );

    expect(screen.getByText('Subscription & Usage')).toBeInTheDocument();
    expect(screen.getByText('4 / 5')).toBeInTheDocument();
    expect(screen.getByText('20 / 25')).toBeInTheDocument();
    expect(screen.getByText('$29 USD')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Upgrade to Pro' }));

    await waitFor(() => {
      expect(mutateCheckoutMock).toHaveBeenCalledWith(
        expect.objectContaining({ planSlug: WORKSPACE_PLANS.PRO }),
      );
    });
    expect(screen.getByRole('alert')).toHaveTextContent('PRO');
  });
});
