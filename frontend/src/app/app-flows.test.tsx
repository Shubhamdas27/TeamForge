import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BILLING_RESOURCES,
  DEFAULT_BILLING_PLANS,
  ERROR_CODES,
  PERMISSIONS,
  SUBSCRIPTION_STATUSES,
  WORKSPACE_PLANS,
} from '@/shared';
import { useBillingStore, useUiStore, useWorkspaceStore } from '@/stores';

vi.mock('@/constants', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    isClerkConfigured: () => true,
  };
});

vi.mock('@clerk/react', () => ({
  ClerkProvider: ({ children }: { children: ReactNode }) => <>{children}</>,
  SignIn: () => <div>Clerk SignIn</div>,
  SignUp: () => <div>Clerk SignUp</div>,
  UserButton: () => <button type="button">Account Menu</button>,
  useAuth: () => ({
    isLoaded: true,
    isSignedIn: true,
    getToken: () => Promise.resolve('test-bearer-token'),
  }),
}));

import { App } from './app';
import { queryClient } from '@/lib';

const PLANS = DEFAULT_BILLING_PLANS.map((plan, index) => ({
  id: `plan-${index}`,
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

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify({ success: true, data }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('Authenticated critical app flows', () => {
  beforeEach(() => {
    queryClient.clear();
    useWorkspaceStore.setState({
      workspaces: [
        {
          id: '550e8400-e29b-41d4-a716-446655440000',
          name: 'Acme Engineering',
          slug: 'acme-eng',
          plan: WORKSPACE_PLANS.FREE,
          logoUrl: null,
          timezone: 'UTC',
          createdAt: '2026-12-01T00:00:00.000Z',
          updatedAt: '2026-12-01T00:00:00.000Z',
        },
      ],
      activeWorkspaceId: '550e8400-e29b-41d4-a716-446655440000',
    });
    useUiStore.setState({
      theme: 'dark',
      sidebarCollapsed: false,
      mobileSidebarOpen: false,
      shortcutsModalOpen: false,
      tourOpen: false,
      hasCompletedTour: false,
    });
    useBillingStore.getState().closeUpgradePrompt();
    window.history.pushState({}, '', '/settings/billing');
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('supports Billing Settings upgrade, shortcuts modal (Ctrl+/), onboarding tour, and 402 quota prompt', async () => {
    const fetchMock = vi.fn((input: RequestInfo | URL) => {
      const url =
        typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
      if (url.includes('/api/v1/workspaces')) {
        return Promise.resolve(
          jsonResponse([
            {
              id: '550e8400-e29b-41d4-a716-446655440000',
              name: 'Acme Engineering',
              slug: 'acme-eng',
              plan: WORKSPACE_PLANS.FREE,
              logoUrl: null,
              timezone: 'UTC',
              createdAt: '2026-12-01T00:00:00.000Z',
              updatedAt: '2026-12-01T00:00:00.000Z',
            },
          ]),
        );
      }
      if (url.includes('/api/v1/members/me')) {
        return Promise.resolve(
          jsonResponse({
            member: {
              id: 'member-1',
              userId: 'user-1',
              email: 'admin@acme.test',
              name: 'Admin User',
              avatarUrl: null,
              role: { id: 'role-admin', name: 'Admin' },
              status: 'active',
              joinedAt: '2026-12-01T00:00:00.000Z',
            },
            permissions: Object.values(PERMISSIONS),
          }),
        );
      }
      if (url.includes('/api/v1/roles') || url.includes('/api/v1/channels')) {
        return Promise.resolve(jsonResponse([]));
      }
      if (url.includes('/api/v1/notifications')) {
        return Promise.resolve(
          jsonResponse({
            items: [],
            unreadCount: 0,
            meta: { total: 0, page: 1, limit: 20, totalPages: 1 },
          }),
        );
      }
      if (url.includes('/api/v1/billing/subscription')) {
        return Promise.resolve(
          jsonResponse({
            id: 'sub-1',
            workspaceId: '550e8400-e29b-41d4-a716-446655440000',
            plan: PLANS[0],
            status: SUBSCRIPTION_STATUSES.ACTIVE,
            stripeConfigured: false,
            stripeCustomerId: null,
            stripeSubscriptionId: null,
            currentPeriodStart: '2026-12-01T00:00:00.000Z',
            currentPeriodEnd: '2026-12-31T00:00:00.000Z',
            cancelAtPeriodEnd: false,
            latestInvoiceUrl: null,
            invoices: [],
            usage: { members: 4, channels: 5, leads: 25, pages: 3 },
            availablePlans: PLANS,
          }),
        );
      }
      if (url.includes('/api/v1/billing/checkout')) {
        return Promise.resolve(
          jsonResponse({
            checkoutUrl: null,
            sessionId: null,
            mode: 'demo_upgraded',
            planSlug: WORKSPACE_PLANS.PRO,
          }),
        );
      }
      if (url.includes('/api/v1/leads')) {
        return Promise.resolve(
          new Response(
            JSON.stringify({
              success: false,
              error: {
                code: ERROR_CODES.PLAN_LIMIT_REACHED,
                message: 'Your Free plan allows up to 25 CRM leads.',
                details: {
                  resource: BILLING_RESOURCES.LEADS,
                  currentUsage: 25,
                  limit: 25,
                  currentPlan: WORKSPACE_PLANS.FREE,
                  recommendedPlan: WORKSPACE_PLANS.PRO,
                },
              },
            }),
            { status: 402, headers: { 'Content-Type': 'application/json' } },
          ),
        );
      }
      return Promise.resolve(jsonResponse({}));
    });
    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('Subscription & Usage')).toBeInTheDocument();
    });
    expect(screen.getByText('25 / 25')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Upgrade to Pro' }));
    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent('PRO');
    });

    fireEvent.keyDown(window, { key: '/', ctrlKey: true });
    expect(screen.getByText('Keyboard Shortcuts')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    fireEvent.click(screen.getByRole('button', { name: 'Workspace tour' }));
    expect(screen.getByText('Welcome to TeamForge')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Skip Tour' }));

    // Triggering 402 PLAN_LIMIT_REACHED via apiFetch opens global UpgradePromptModal automatically
    const { apiFetch } = await import('@/lib/api-client');
    await expect(
      apiFetch('/api/v1/leads', {
        method: 'POST',
        body: JSON.stringify({ title: 'Blocked Lead' }),
      }),
    ).rejects.toThrow(/25 CRM leads/);
    await waitFor(() => {
      expect(screen.getByText('Plan Limit Reached')).toBeInTheDocument();
    });
  });
});
