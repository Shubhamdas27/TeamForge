import type Stripe from 'stripe';
import {
  BILLING_RESOURCES,
  SUBSCRIPTION_STATUSES,
  WORKSPACE_PLANS,
  type BillingInvoiceDto,
  type BillingResource,
  type CheckoutSessionResultDto,
  type CreateCheckoutSessionInput,
  type CreatePortalSessionInput,
  type CustomerPortalResultDto,
  type PlanLimitDetailsDto,
  type WorkspacePlan,
  type WorkspaceSubscriptionDto,
} from '../shared/index.js';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { prisma } from '../lib/prisma.js';
import { BadRequestError, NotFoundError, PlanLimitError } from '../utils/errors.js';
import {
  countBillingResourceUsage,
  ensureBillingPlans,
  ensureWorkspaceSubscriptionRecord,
  getResourceLimitFromPlan,
  getStripeClient,
  getWorkspaceUsageCounts,
  isWorkspacePlan,
  mapSubscriptionToDto,
  mergeInvoiceRecord,
  normalizeSubscriptionStatus,
  resolvePlanStripePriceId,
} from './billing-helpers.js';

const RESOURCE_LABELS: Record<BillingResource, string> = {
  [BILLING_RESOURCES.MEMBERS]: 'workspace members',
  [BILLING_RESOURCES.CHANNELS]: 'channels',
  [BILLING_RESOURCES.LEADS]: 'CRM leads',
  [BILLING_RESOURCES.PAGES]: 'knowledge base pages',
};

export async function getWorkspaceSubscription(
  workspaceId: string,
): Promise<WorkspaceSubscriptionDto> {
  const [{ subscription, plans }, usage] = await Promise.all([
    ensureWorkspaceSubscriptionRecord(workspaceId),
    getWorkspaceUsageCounts(workspaceId),
  ]);

  return mapSubscriptionToDto(subscription, usage, plans, Boolean(getStripeClient()));
}

export async function checkPlanQuota(
  workspaceId: string,
  resource: BillingResource,
): Promise<void> {
  const { subscription } = await ensureWorkspaceSubscriptionRecord(workspaceId);
  const limit = getResourceLimitFromPlan(subscription.plan, resource);
  if (limit === null) {
    return;
  }

  const currentUsage = await countBillingResourceUsage(workspaceId, resource);
  if (currentUsage < limit) {
    return;
  }

  const currentPlan = isWorkspacePlan(subscription.plan.slug)
    ? subscription.plan.slug
    : WORKSPACE_PLANS.FREE;
  const recommendedPlan: WorkspacePlan =
    currentPlan === WORKSPACE_PLANS.FREE ? WORKSPACE_PLANS.PRO : WORKSPACE_PLANS.ENTERPRISE;

  const details: PlanLimitDetailsDto = {
    resource,
    currentUsage,
    limit,
    currentPlan,
    recommendedPlan,
  };

  throw new PlanLimitError(
    `Your ${subscription.plan.name} plan allows up to ${limit} ${RESOURCE_LABELS[resource]}. Upgrade to ${recommendedPlan === WORKSPACE_PLANS.PRO ? 'Pro' : 'Enterprise'} to add more.`,
    details,
  );
}

export async function createBillingCheckoutSession(
  workspaceId: string,
  actorEmail: string,
  input: CreateCheckoutSessionInput,
): Promise<CheckoutSessionResultDto> {
  const { subscription, plans } = await ensureWorkspaceSubscriptionRecord(workspaceId);
  const targetPlan = plans.find((plan) => plan.slug === input.planSlug);
  if (!targetPlan) {
    throw new NotFoundError(`Billing plan "${input.planSlug}" does not exist`);
  }

  const stripe = getStripeClient();
  const stripePriceId = targetPlan.stripePriceId ?? resolvePlanStripePriceId(input.planSlug);

  // Instant demo/local downgrade to Free or unconfigured Stripe environment fallback
  if (!stripe || !stripePriceId || input.planSlug === WORKSPACE_PLANS.FREE) {
    const now = new Date();
    const periodEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    const updatedInvoices =
      targetPlan.monthlyPriceCents > 0
        ? mergeInvoiceRecord(subscription.invoices, {
            id: `demo_inv_${Date.now()}`,
            amountPaidCents: targetPlan.monthlyPriceCents,
            currency: 'usd',
            status: 'paid',
            invoiceUrl: null,
            paidAt: now.toISOString(),
          })
        : undefined;

    await prisma.$transaction([
      prisma.subscription.update({
        where: { workspaceId },
        data: {
          planId: targetPlan.id,
          planSlug: targetPlan.slug,
          status: SUBSCRIPTION_STATUSES.ACTIVE,
          currentPeriodStart: now,
          currentPeriodEnd: periodEnd,
          cancelAtPeriodEnd: false,
          ...(updatedInvoices ? { invoices: updatedInvoices } : {}),
        },
      }),
      prisma.workspace.update({
        where: { id: workspaceId },
        data: { plan: targetPlan.slug },
      }),
    ]);

    return {
      checkoutUrl: null,
      sessionId: null,
      mode: 'demo_upgraded',
      planSlug: input.planSlug,
    };
  }

  const successUrl =
    input.successUrl ??
    `${env.FRONTEND_URL.replace(/\/$/, '')}/settings/billing?checkout=success&plan=${input.planSlug}`;
  const cancelUrl =
    input.cancelUrl ?? `${env.FRONTEND_URL.replace(/\/$/, '')}/pricing?checkout=canceled`;

  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    line_items: [{ price: stripePriceId, quantity: 1 }],
    client_reference_id: workspaceId,
    metadata: { workspaceId, planSlug: input.planSlug },
    subscription_data: {
      metadata: { workspaceId, planSlug: input.planSlug },
    },
    ...(subscription.stripeCustomerId
      ? { customer: subscription.stripeCustomerId }
      : { customer_email: actorEmail }),
    success_url: successUrl,
    cancel_url: cancelUrl,
  });

  return {
    checkoutUrl: session.url,
    sessionId: session.id,
    mode: 'stripe',
    planSlug: input.planSlug,
  };
}

export async function createCustomerPortalSession(
  workspaceId: string,
  input: CreatePortalSessionInput,
): Promise<CustomerPortalResultDto> {
  const { subscription } = await ensureWorkspaceSubscriptionRecord(workspaceId);
  const stripe = getStripeClient();
  if (!stripe || !subscription.stripeCustomerId) {
    return {
      portalUrl: null,
      mode: 'unavailable',
    };
  }

  const returnUrl = input.returnUrl ?? `${env.FRONTEND_URL.replace(/\/$/, '')}/settings/billing`;
  const session = await stripe.billingPortal.sessions.create({
    customer: subscription.stripeCustomerId,
    return_url: returnUrl,
  });

  return {
    portalUrl: session.url,
    mode: 'stripe',
  };
}

function resolveStripeSubscriptionPeriod(sub: Stripe.Subscription): {
  currentPeriodStart: Date | null;
  currentPeriodEnd: Date | null;
} {
  const firstItem = sub.items.data[0];
  if (!firstItem) {
    return { currentPeriodStart: null, currentPeriodEnd: null };
  }
  return {
    currentPeriodStart: new Date(firstItem.current_period_start * 1000),
    currentPeriodEnd: new Date(firstItem.current_period_end * 1000),
  };
}

async function resolveTargetWorkspaceByStripeIds(
  metadataWorkspaceId: string | undefined,
  stripeSubscriptionId: string | null,
  stripeCustomerId: string | null,
): Promise<string | null> {
  if (metadataWorkspaceId) {
    return metadataWorkspaceId;
  }
  if (stripeSubscriptionId) {
    const bySub = await prisma.subscription.findFirst({
      where: { stripeSubscriptionId },
      select: { workspaceId: true },
    });
    if (bySub) {
      return bySub.workspaceId;
    }
  }
  if (stripeCustomerId) {
    const byCustomer = await prisma.subscription.findFirst({
      where: { stripeCustomerId },
      select: { workspaceId: true },
    });
    if (byCustomer) {
      return byCustomer.workspaceId;
    }
  }
  return null;
}

async function resolveTargetPlan(
  metadataSlug: string | undefined,
  stripePriceId: string | undefined,
) {
  const plans = await ensureBillingPlans();
  if (metadataSlug && isWorkspacePlan(metadataSlug)) {
    const matched = plans.find((plan) => plan.slug === metadataSlug);
    if (matched) {
      return matched;
    }
  }
  if (stripePriceId) {
    const byDbPrice = plans.find((plan) => plan.stripePriceId === stripePriceId);
    if (byDbPrice) {
      return byDbPrice;
    }
    if (stripePriceId === env.STRIPE_ENTERPRISE_PRICE_ID) {
      const enterprisePlan = plans.find((plan) => plan.slug === WORKSPACE_PLANS.ENTERPRISE);
      if (enterprisePlan) {
        return enterprisePlan;
      }
    }
    if (stripePriceId === env.STRIPE_PRO_PRICE_ID) {
      const proPlan = plans.find((plan) => plan.slug === WORKSPACE_PLANS.PRO);
      if (proPlan) {
        return proPlan;
      }
    }
  }
  const resolved = plans.find((plan) => plan.slug === WORKSPACE_PLANS.PRO) ?? plans[0];
  if (!resolved) {
    throw new NotFoundError('No active billing plans configured');
  }
  return resolved;
}

export async function handleStripeWebhook(
  rawBody: Buffer | undefined,
  signature: string | undefined,
): Promise<{ received: boolean; eventType: string }> {
  const stripe = getStripeClient();
  const webhookSecret = env.STRIPE_WEBHOOK_SECRET?.trim();
  if (!stripe || !webhookSecret) {
    throw new BadRequestError('Stripe webhook handler is not configured');
  }
  if (!rawBody || !signature) {
    throw new BadRequestError('Missing Stripe webhook signature or body');
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (error) {
    logger.warn({ err: error }, 'Invalid Stripe webhook signature');
    throw new BadRequestError('Invalid Stripe webhook signature');
  }

  switch (event.type) {
    case 'checkout.session.completed': {
      const session = event.data.object;
      const workspaceId = session.metadata?.['workspaceId'] ?? session.client_reference_id ?? null;
      if (!workspaceId) {
        break;
      }
      const plan = await resolveTargetPlan(session.metadata?.['planSlug'], undefined);
      const stripeCustomerId =
        typeof session.customer === 'string' ? session.customer : (session.customer?.id ?? null);
      const stripeSubscriptionId =
        typeof session.subscription === 'string'
          ? session.subscription
          : (session.subscription?.id ?? null);

      await ensureWorkspaceSubscriptionRecord(workspaceId);
      await prisma.$transaction([
        prisma.subscription.update({
          where: { workspaceId },
          data: {
            planId: plan.id,
            planSlug: plan.slug,
            status: SUBSCRIPTION_STATUSES.ACTIVE,
            stripeCustomerId,
            stripeSubscriptionId,
            cancelAtPeriodEnd: false,
          },
        }),
        prisma.workspace.update({
          where: { id: workspaceId },
          data: { plan: plan.slug },
        }),
      ]);
      break;
    }

    case 'customer.subscription.created':
    case 'customer.subscription.updated': {
      const sub = event.data.object;
      const stripeCustomerId = typeof sub.customer === 'string' ? sub.customer : sub.customer.id;
      const workspaceId = await resolveTargetWorkspaceByStripeIds(
        sub.metadata['workspaceId'],
        sub.id,
        stripeCustomerId,
      );
      if (!workspaceId) {
        break;
      }

      const stripePriceId = sub.items.data[0]?.price.id;
      const plan = await resolveTargetPlan(sub.metadata['planSlug'], stripePriceId);
      const { currentPeriodStart, currentPeriodEnd } = resolveStripeSubscriptionPeriod(sub);

      await ensureWorkspaceSubscriptionRecord(workspaceId);
      await prisma.$transaction([
        prisma.subscription.update({
          where: { workspaceId },
          data: {
            planId: plan.id,
            planSlug: plan.slug,
            status: normalizeSubscriptionStatus(sub.status),
            stripeCustomerId,
            stripeSubscriptionId: sub.id,
            currentPeriodStart,
            currentPeriodEnd,
            cancelAtPeriodEnd: sub.cancel_at_period_end,
          },
        }),
        prisma.workspace.update({
          where: { id: workspaceId },
          data: { plan: plan.slug },
        }),
      ]);
      break;
    }

    case 'customer.subscription.deleted': {
      const sub = event.data.object;
      const stripeCustomerId = typeof sub.customer === 'string' ? sub.customer : sub.customer.id;
      const workspaceId = await resolveTargetWorkspaceByStripeIds(
        sub.metadata['workspaceId'],
        sub.id,
        stripeCustomerId,
      );
      if (!workspaceId) {
        break;
      }

      const plans = await ensureBillingPlans();
      const freePlan = plans.find((plan) => plan.slug === WORKSPACE_PLANS.FREE) ?? plans[0];
      if (!freePlan) {
        break;
      }

      await prisma.$transaction([
        prisma.subscription.update({
          where: { workspaceId },
          data: {
            planId: freePlan.id,
            planSlug: WORKSPACE_PLANS.FREE,
            status: SUBSCRIPTION_STATUSES.CANCELED,
            cancelAtPeriodEnd: false,
          },
        }),
        prisma.workspace.update({
          where: { id: workspaceId },
          data: { plan: WORKSPACE_PLANS.FREE },
        }),
      ]);
      break;
    }

    case 'invoice.paid': {
      const invoice = event.data.object;
      const parentSub = invoice.parent?.subscription_details?.subscription;
      const stripeSubscriptionId =
        typeof parentSub === 'string' ? parentSub : (parentSub?.id ?? null);
      const stripeCustomerId =
        typeof invoice.customer === 'string' ? invoice.customer : (invoice.customer?.id ?? null);
      const workspaceId = await resolveTargetWorkspaceByStripeIds(
        invoice.metadata?.['workspaceId'],
        stripeSubscriptionId,
        stripeCustomerId,
      );
      if (!workspaceId) {
        break;
      }

      const existing = await prisma.subscription.findUnique({
        where: { workspaceId },
        select: { invoices: true },
      });
      if (!existing) {
        break;
      }

      const paidTimestampSeconds = invoice.status_transitions.paid_at ?? invoice.created;
      const invoiceRecord: BillingInvoiceDto = {
        id: invoice.id,
        amountPaidCents: invoice.amount_paid,
        currency: invoice.currency,
        status: invoice.status ?? 'paid',
        invoiceUrl: invoice.hosted_invoice_url ?? null,
        paidAt: new Date(paidTimestampSeconds * 1000).toISOString(),
      };

      await prisma.subscription.update({
        where: { workspaceId },
        data: {
          status: SUBSCRIPTION_STATUSES.ACTIVE,
          latestInvoiceUrl: invoice.hosted_invoice_url ?? null,
          invoices: mergeInvoiceRecord(existing.invoices, invoiceRecord),
        },
      });
      break;
    }

    default:
      break;
  }

  return { received: true, eventType: event.type };
}
