import { type Plan, type Prisma, type Subscription } from '@prisma/client';
import Stripe from 'stripe';
import {
  BILLING_RESOURCES,
  DEFAULT_BILLING_PLANS,
  SUBSCRIPTION_STATUSES,
  WORKSPACE_PLANS,
  type BillingInvoiceDto,
  type BillingResource,
  type BillingUsageCountsDto,
  type PlanDto,
  type SubscriptionStatus,
  type WorkspacePlan,
  type WorkspaceSubscriptionDto,
} from '../shared/index.js';
import { env } from '../config/env.js';
import { prisma } from '../lib/prisma.js';

let cachedStripeClient: Stripe | null | undefined;

export function getStripeClient(): Stripe | null {
  if (cachedStripeClient !== undefined) {
    return cachedStripeClient;
  }
  const secretKey = env.STRIPE_SECRET_KEY?.trim();
  cachedStripeClient = secretKey ? new Stripe(secretKey) : null;
  return cachedStripeClient;
}

export function resetCachedStripeClientForTest(): void {
  cachedStripeClient = undefined;
}

export function resolvePlanStripePriceId(slug: WorkspacePlan): string | null {
  if (slug === WORKSPACE_PLANS.PRO) {
    return env.STRIPE_PRO_PRICE_ID?.trim() || null;
  }
  if (slug === WORKSPACE_PLANS.ENTERPRISE) {
    return env.STRIPE_ENTERPRISE_PRICE_ID?.trim() || null;
  }
  return null;
}

export function isWorkspacePlan(value: string): value is WorkspacePlan {
  return (
    value === WORKSPACE_PLANS.FREE ||
    value === WORKSPACE_PLANS.PRO ||
    value === WORKSPACE_PLANS.ENTERPRISE
  );
}

export function normalizeSubscriptionStatus(status: string): SubscriptionStatus {
  switch (status) {
    case SUBSCRIPTION_STATUSES.ACTIVE:
    case SUBSCRIPTION_STATUSES.TRIALING:
    case SUBSCRIPTION_STATUSES.PAST_DUE:
    case SUBSCRIPTION_STATUSES.CANCELED:
    case SUBSCRIPTION_STATUSES.INCOMPLETE:
      return status;
    default:
      return SUBSCRIPTION_STATUSES.INCOMPLETE;
  }
}

export function parseStoredInvoices(raw: unknown): BillingInvoiceDto[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.filter((item): item is BillingInvoiceDto => {
    if (!item || typeof item !== 'object') {
      return false;
    }
    const candidate = item as Record<string, unknown>;
    return (
      typeof candidate['id'] === 'string' &&
      typeof candidate['amountPaidCents'] === 'number' &&
      typeof candidate['currency'] === 'string' &&
      typeof candidate['status'] === 'string' &&
      typeof candidate['paidAt'] === 'string'
    );
  });
}

export function mergeInvoiceRecord(
  existingRaw: unknown,
  nextInvoice: BillingInvoiceDto,
): Prisma.InputJsonValue {
  const existing = parseStoredInvoices(existingRaw).filter((item) => item.id !== nextInvoice.id);
  const merged = [nextInvoice, ...existing].slice(0, 24);
  return merged as unknown as Prisma.InputJsonValue;
}

export function mapPlanRecordToDto(plan: Plan): PlanDto {
  const features = Array.isArray(plan.features)
    ? plan.features.filter((entry): entry is string => typeof entry === 'string')
    : [];

  return {
    id: plan.id,
    slug: isWorkspacePlan(plan.slug) ? plan.slug : WORKSPACE_PLANS.FREE,
    name: plan.name,
    description: plan.description,
    monthlyPriceCents: plan.monthlyPriceCents,
    maxMembers: plan.maxMembers,
    maxChannels: plan.maxChannels,
    maxLeads: plan.maxLeads,
    maxPages: plan.maxPages,
    features,
    sortOrder: plan.sortOrder,
  };
}

export async function ensureBillingPlans(): Promise<Plan[]> {
  const existing = await prisma.plan.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' },
  });

  if (existing.length >= DEFAULT_BILLING_PLANS.length) {
    return existing;
  }

  for (const plan of DEFAULT_BILLING_PLANS) {
    const stripePriceId = resolvePlanStripePriceId(plan.slug);
    await prisma.plan.upsert({
      where: { slug: plan.slug },
      update: {
        name: plan.name,
        description: plan.description,
        monthlyPriceCents: plan.monthlyPriceCents,
        maxMembers: plan.maxMembers,
        maxChannels: plan.maxChannels,
        maxLeads: plan.maxLeads,
        maxPages: plan.maxPages,
        features: [...plan.features],
        sortOrder: plan.sortOrder,
        ...(stripePriceId ? { stripePriceId } : {}),
      },
      create: {
        slug: plan.slug,
        name: plan.name,
        description: plan.description,
        monthlyPriceCents: plan.monthlyPriceCents,
        stripePriceId,
        maxMembers: plan.maxMembers,
        maxChannels: plan.maxChannels,
        maxLeads: plan.maxLeads,
        maxPages: plan.maxPages,
        features: [...plan.features],
        sortOrder: plan.sortOrder,
      },
    });
  }

  return prisma.plan.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: 'asc' },
  });
}

export async function ensureWorkspaceSubscriptionRecord(
  workspaceId: string,
): Promise<{ subscription: Subscription & { plan: Plan }; plans: Plan[] }> {
  const plans = await ensureBillingPlans();
  const existing = await prisma.subscription.findUnique({
    where: { workspaceId },
    include: { plan: true },
  });
  if (existing) {
    return { subscription: existing, plans };
  }

  const workspace = await prisma.workspace.findUnique({
    where: { id: workspaceId },
    select: { plan: true },
  });
  const targetSlug =
    workspace?.plan && isWorkspacePlan(workspace.plan) ? workspace.plan : WORKSPACE_PLANS.FREE;
  const fallbackPlan =
    plans.find((plan) => plan.slug === targetSlug) ??
    plans.find((plan) => plan.slug === WORKSPACE_PLANS.FREE) ??
    plans[0];
  if (!fallbackPlan) {
    throw new Error('Default billing plans could not be initialized');
  }

  const created = await prisma.subscription.create({
    data: {
      workspaceId,
      planId: fallbackPlan.id,
      planSlug: fallbackPlan.slug,
      status: SUBSCRIPTION_STATUSES.ACTIVE,
      currentPeriodStart: new Date(),
      currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
    include: { plan: true },
  });

  return { subscription: created, plans };
}

export async function getWorkspaceUsageCounts(workspaceId: string): Promise<BillingUsageCountsDto> {
  const [members, channels, leads, pages] = await Promise.all([
    prisma.member.count({ where: { workspaceId, deletedAt: null } }),
    prisma.channel.count({ where: { workspaceId, deletedAt: null } }),
    prisma.lead.count({ where: { workspaceId, deletedAt: null } }),
    prisma.page.count({ where: { workspaceId, deletedAt: null } }),
  ]);

  return { members, channels, leads, pages };
}

export async function countBillingResourceUsage(
  workspaceId: string,
  resource: BillingResource,
): Promise<number> {
  switch (resource) {
    case BILLING_RESOURCES.MEMBERS:
      return prisma.member.count({ where: { workspaceId, deletedAt: null } });
    case BILLING_RESOURCES.CHANNELS:
      return prisma.channel.count({ where: { workspaceId, deletedAt: null } });
    case BILLING_RESOURCES.LEADS:
      return prisma.lead.count({ where: { workspaceId, deletedAt: null } });
    case BILLING_RESOURCES.PAGES:
      return prisma.page.count({ where: { workspaceId, deletedAt: null } });
  }
}

export function getResourceLimitFromPlan(plan: Plan, resource: BillingResource): number | null {
  switch (resource) {
    case BILLING_RESOURCES.MEMBERS:
      return plan.maxMembers;
    case BILLING_RESOURCES.CHANNELS:
      return plan.maxChannels;
    case BILLING_RESOURCES.LEADS:
      return plan.maxLeads;
    case BILLING_RESOURCES.PAGES:
      return plan.maxPages;
  }
}

export function mapSubscriptionToDto(
  subscription: Subscription & { plan: Plan },
  usage: BillingUsageCountsDto,
  availablePlans: Plan[],
  stripeConfigured: boolean,
): WorkspaceSubscriptionDto {
  return {
    id: subscription.id,
    workspaceId: subscription.workspaceId,
    plan: mapPlanRecordToDto(subscription.plan),
    status: normalizeSubscriptionStatus(subscription.status),
    stripeConfigured,
    stripeCustomerId: subscription.stripeCustomerId,
    stripeSubscriptionId: subscription.stripeSubscriptionId,
    currentPeriodStart: subscription.currentPeriodStart?.toISOString() ?? null,
    currentPeriodEnd: subscription.currentPeriodEnd?.toISOString() ?? null,
    cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
    latestInvoiceUrl: subscription.latestInvoiceUrl,
    invoices: parseStoredInvoices(subscription.invoices),
    usage,
    availablePlans: availablePlans.map(mapPlanRecordToDto),
  };
}
