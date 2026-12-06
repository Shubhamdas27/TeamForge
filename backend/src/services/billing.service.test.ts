import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BILLING_RESOURCES,
  ERROR_CODES,
  SUBSCRIPTION_STATUSES,
  WORKSPACE_PLANS,
} from '../shared/index.js';
import { buildOpenApiSpec } from '../docs/openapi.js';
import { BadRequestError, PlanLimitError } from '../utils/errors.js';

const {
  prismaMock,
  envMock,
  stripeConstructEventMock,
  stripeCheckoutCreateMock,
  stripePortalCreateMock,
} = vi.hoisted(() => ({
  prismaMock: {
    plan: {
      findMany: vi.fn(),
      upsert: vi.fn(),
    },
    subscription: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    workspace: {
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    member: { count: vi.fn() },
    channel: { count: vi.fn() },
    lead: { count: vi.fn() },
    page: { count: vi.fn() },
    $transaction: vi.fn((ops: unknown[]) => Promise.resolve(ops)),
  },
  envMock: {
    NODE_ENV: 'test',
    FRONTEND_URL: 'http://localhost:5173',
    STRIPE_SECRET_KEY: undefined as string | undefined,
    STRIPE_WEBHOOK_SECRET: undefined as string | undefined,
    STRIPE_PRO_PRICE_ID: undefined as string | undefined,
    STRIPE_ENTERPRISE_PRICE_ID: undefined as string | undefined,
  },
  stripeConstructEventMock: vi.fn(),
  stripeCheckoutCreateMock: vi.fn(),
  stripePortalCreateMock: vi.fn(),
}));

vi.mock('../lib/prisma.js', () => ({
  prisma: prismaMock,
  createTenantPrisma: vi.fn(),
  pingDatabase: vi.fn(),
}));

vi.mock('../config/env.js', () => ({
  env: envMock,
}));

vi.mock('stripe', () => {
  class MockStripe {
    public checkout = {
      sessions: {
        create: stripeCheckoutCreateMock,
      },
    };
    public billingPortal = {
      sessions: {
        create: stripePortalCreateMock,
      },
    };
    public webhooks = {
      constructEvent: stripeConstructEventMock,
    };
  }
  return { default: MockStripe };
});

import { resetCachedStripeClientForTest } from './billing-helpers.js';
import {
  checkPlanQuota,
  createBillingCheckoutSession,
  createCustomerPortalSession,
  getWorkspaceSubscription,
  handleStripeWebhook,
} from './billing.service.js';

const now = new Date('2026-12-01T00:00:00.000Z');
const later = new Date('2026-12-31T00:00:00.000Z');

const FREE_PLAN = {
  id: 'plan-free',
  slug: WORKSPACE_PLANS.FREE,
  name: 'Free',
  description: 'Free tier',
  monthlyPriceCents: 0,
  stripePriceId: null,
  maxMembers: 5,
  maxChannels: 10,
  maxLeads: 25,
  maxPages: 15,
  features: ['Up to 5 workspace members'],
  isActive: true,
  sortOrder: 0,
  createdAt: now,
  updatedAt: now,
};

const PRO_PLAN = {
  id: 'plan-pro',
  slug: WORKSPACE_PLANS.PRO,
  name: 'Pro',
  description: 'Pro tier',
  monthlyPriceCents: 2900,
  stripePriceId: 'price_pro_123',
  maxMembers: 50,
  maxChannels: null,
  maxLeads: null,
  maxPages: null,
  features: ['Up to 50 workspace members'],
  isActive: true,
  sortOrder: 1,
  createdAt: now,
  updatedAt: now,
};

const ENTERPRISE_PLAN = {
  id: 'plan-ent',
  slug: WORKSPACE_PLANS.ENTERPRISE,
  name: 'Enterprise',
  description: 'Enterprise tier',
  monthlyPriceCents: 9900,
  stripePriceId: 'price_ent_123',
  maxMembers: null,
  maxChannels: null,
  maxLeads: null,
  maxPages: null,
  features: ['Unlimited everything'],
  isActive: true,
  sortOrder: 2,
  createdAt: now,
  updatedAt: now,
};

describe('billing service & OpenAPI specification', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    resetCachedStripeClientForTest();
    envMock.STRIPE_SECRET_KEY = undefined;
    envMock.STRIPE_WEBHOOK_SECRET = undefined;
    envMock.STRIPE_PRO_PRICE_ID = undefined;
    envMock.STRIPE_ENTERPRISE_PRICE_ID = undefined;

    prismaMock.plan.findMany.mockResolvedValue([FREE_PLAN, PRO_PLAN, ENTERPRISE_PLAN]);
    prismaMock.subscription.findUnique.mockResolvedValue({
      id: 'sub-1',
      workspaceId: 'ws-1',
      planId: FREE_PLAN.id,
      planSlug: WORKSPACE_PLANS.FREE,
      stripeCustomerId: null,
      stripeSubscriptionId: null,
      status: SUBSCRIPTION_STATUSES.ACTIVE,
      currentPeriodStart: now,
      currentPeriodEnd: later,
      cancelAtPeriodEnd: false,
      latestInvoiceUrl: null,
      invoices: [],
      createdAt: now,
      updatedAt: now,
      plan: FREE_PLAN,
    });
    prismaMock.member.count.mockResolvedValue(2);
    prismaMock.channel.count.mockResolvedValue(3);
    prismaMock.lead.count.mockResolvedValue(5);
    prismaMock.page.count.mockResolvedValue(4);
    prismaMock.subscription.update.mockResolvedValue({});
    prismaMock.workspace.update.mockResolvedValue({});
  });

  it('returns workspace subscription details, available plans, and live usage counts', async () => {
    const result = await getWorkspaceSubscription('ws-1');

    expect(result.plan.slug).toBe(WORKSPACE_PLANS.FREE);
    expect(result.usage).toEqual({ members: 2, channels: 3, leads: 5, pages: 4 });
    expect(result.availablePlans).toHaveLength(3);
    expect(result.stripeConfigured).toBe(false);
  });

  it('enforces plan quota limits with PlanLimitError (402) and permits unlimited Pro quotas', async () => {
    prismaMock.lead.count.mockResolvedValueOnce(24);
    await expect(checkPlanQuota('ws-1', BILLING_RESOURCES.LEADS)).resolves.toBeUndefined();

    prismaMock.lead.count.mockResolvedValueOnce(25);
    await expect(checkPlanQuota('ws-1', BILLING_RESOURCES.LEADS)).rejects.toMatchObject({
      statusCode: 402,
      code: ERROR_CODES.PLAN_LIMIT_REACHED,
      details: {
        resource: BILLING_RESOURCES.LEADS,
        currentUsage: 25,
        limit: 25,
        currentPlan: WORKSPACE_PLANS.FREE,
        recommendedPlan: WORKSPACE_PLANS.PRO,
      },
    });

    try {
      prismaMock.lead.count.mockResolvedValueOnce(25);
      await checkPlanQuota('ws-1', BILLING_RESOURCES.LEADS);
    } catch (error) {
      expect(error).toBeInstanceOf(PlanLimitError);
    }

    prismaMock.subscription.findUnique.mockResolvedValueOnce({
      id: 'sub-1',
      workspaceId: 'ws-1',
      planId: PRO_PLAN.id,
      planSlug: WORKSPACE_PLANS.PRO,
      plan: PRO_PLAN,
    });
    await expect(checkPlanQuota('ws-1', BILLING_RESOURCES.LEADS)).resolves.toBeUndefined();
    expect(prismaMock.lead.count).toHaveBeenCalledTimes(3);
  });

  it('performs local demo upgrade when Stripe is unconfigured and creates Stripe session when configured', async () => {
    const demoResult = await createBillingCheckoutSession('ws-1', 'admin@acme.test', {
      planSlug: WORKSPACE_PLANS.PRO,
    });
    expect(demoResult).toEqual({
      checkoutUrl: null,
      sessionId: null,
      mode: 'demo_upgraded',
      planSlug: WORKSPACE_PLANS.PRO,
    });
    expect(prismaMock.subscription.update.mock.calls[0]?.[0]).toMatchObject({
      where: { workspaceId: 'ws-1' },
      data: { planSlug: WORKSPACE_PLANS.PRO },
    });

    envMock.STRIPE_SECRET_KEY = 'sk_test_123';
    envMock.STRIPE_PRO_PRICE_ID = 'price_pro_123';
    resetCachedStripeClientForTest();
    stripeCheckoutCreateMock.mockResolvedValueOnce({
      id: 'cs_test_1',
      url: 'https://checkout.stripe.com/c/pay/cs_test_1',
    });

    const stripeResult = await createBillingCheckoutSession('ws-1', 'admin@acme.test', {
      planSlug: WORKSPACE_PLANS.PRO,
    });
    expect(stripeResult).toEqual({
      checkoutUrl: 'https://checkout.stripe.com/c/pay/cs_test_1',
      sessionId: 'cs_test_1',
      mode: 'stripe',
      planSlug: WORKSPACE_PLANS.PRO,
    });
  });

  it('creates customer portal session when Stripe customer ID exists', async () => {
    const unavailable = await createCustomerPortalSession('ws-1', {});
    expect(unavailable).toEqual({ portalUrl: null, mode: 'unavailable' });

    envMock.STRIPE_SECRET_KEY = 'sk_test_123';
    resetCachedStripeClientForTest();
    prismaMock.subscription.findUnique.mockResolvedValueOnce({
      id: 'sub-1',
      workspaceId: 'ws-1',
      stripeCustomerId: 'cus_123',
      plan: PRO_PLAN,
    });
    stripePortalCreateMock.mockResolvedValueOnce({
      url: 'https://billing.stripe.com/p/session/test',
    });

    const available = await createCustomerPortalSession('ws-1', {});
    expect(available).toEqual({
      portalUrl: 'https://billing.stripe.com/p/session/test',
      mode: 'stripe',
    });
  });

  it('verifies Stripe webhooks and handles checkout, subscription update, delete, and invoice.paid', async () => {
    await expect(handleStripeWebhook(Buffer.from('{}'), 'sig')).rejects.toBeInstanceOf(
      BadRequestError,
    );

    envMock.STRIPE_SECRET_KEY = 'sk_test_123';
    envMock.STRIPE_WEBHOOK_SECRET = 'whsec_test_123';
    resetCachedStripeClientForTest();

    stripeConstructEventMock.mockReturnValueOnce({
      type: 'checkout.session.completed',
      data: {
        object: {
          client_reference_id: 'ws-1',
          metadata: { workspaceId: 'ws-1', planSlug: WORKSPACE_PLANS.PRO },
          customer: 'cus_999',
          subscription: 'sub_stripe_999',
        },
      },
    });
    const checkoutEvent = await handleStripeWebhook(Buffer.from('{}'), 'sig_valid');
    expect(checkoutEvent).toEqual({ received: true, eventType: 'checkout.session.completed' });
    expect(prismaMock.subscription.update.mock.calls[0]?.[0]).toMatchObject({
      data: {
        planSlug: WORKSPACE_PLANS.PRO,
        stripeCustomerId: 'cus_999',
        stripeSubscriptionId: 'sub_stripe_999',
      },
    });

    stripeConstructEventMock.mockReturnValueOnce({
      type: 'customer.subscription.deleted',
      data: {
        object: {
          id: 'sub_stripe_999',
          customer: 'cus_999',
          metadata: { workspaceId: 'ws-1' },
        },
      },
    });
    const canceledEvent = await handleStripeWebhook(Buffer.from('{}'), 'sig_valid');
    expect(canceledEvent).toEqual({ received: true, eventType: 'customer.subscription.deleted' });
    expect(prismaMock.workspace.update).toHaveBeenCalledWith({
      where: { id: 'ws-1' },
      data: { plan: WORKSPACE_PLANS.FREE },
    });

    stripeConstructEventMock.mockReturnValueOnce({
      type: 'invoice.paid',
      data: {
        object: {
          id: 'in_123',
          amount_paid: 2900,
          currency: 'usd',
          status: 'paid',
          hosted_invoice_url: 'https://invoice.stripe.com/in_123',
          created: 1796000000,
          customer: 'cus_999',
          metadata: { workspaceId: 'ws-1' },
          parent: { subscription_details: { subscription: 'sub_stripe_999' } },
          status_transitions: { paid_at: 1796000100 },
        },
      },
    });
    const paidEvent = await handleStripeWebhook(Buffer.from('{}'), 'sig_valid');
    expect(paidEvent).toEqual({ received: true, eventType: 'invoice.paid' });
    expect(prismaMock.subscription.update.mock.calls[2]?.[0]).toMatchObject({
      data: {
        latestInvoiceUrl: 'https://invoice.stripe.com/in_123',
      },
    });
  });

  it('builds valid OpenAPI 3.1 JSON spec from Zod validators', () => {
    const spec = buildOpenApiSpec('https://api.teamforge.example') as {
      openapi: string;
      paths: Record<string, unknown>;
    };
    expect(spec.openapi).toBe('3.1.0');
    expect(spec.paths['/api/v1/billing/subscription']).toBeDefined();
    expect(spec.paths['/api/v1/billing/checkout']).toBeDefined();
    expect(spec.paths['/api/v1/leads']).toBeDefined();
  });
});
