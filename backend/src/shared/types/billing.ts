import type { BillingResource, SubscriptionStatus } from '../constants/billing.js';
import type { WorkspacePlan } from '../constants/roles.js';

export interface PlanDto {
  id: string;
  slug: WorkspacePlan;
  name: string;
  description: string;
  monthlyPriceCents: number;
  maxMembers: number | null;
  maxChannels: number | null;
  maxLeads: number | null;
  maxPages: number | null;
  features: string[];
  sortOrder: number;
}

export interface BillingInvoiceDto {
  id: string;
  amountPaidCents: number;
  currency: string;
  status: string;
  invoiceUrl: string | null;
  paidAt: string;
}

export interface BillingUsageCountsDto {
  members: number;
  channels: number;
  leads: number;
  pages: number;
}

export interface WorkspaceSubscriptionDto {
  id: string;
  workspaceId: string;
  plan: PlanDto;
  status: SubscriptionStatus;
  stripeConfigured: boolean;
  stripeCustomerId: string | null;
  stripeSubscriptionId: string | null;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  latestInvoiceUrl: string | null;
  invoices: BillingInvoiceDto[];
  usage: BillingUsageCountsDto;
  availablePlans: PlanDto[];
}

export interface CheckoutSessionResultDto {
  checkoutUrl: string | null;
  sessionId: string | null;
  mode: 'stripe' | 'demo_upgraded';
  planSlug: WorkspacePlan;
}

export interface CustomerPortalResultDto {
  portalUrl: string | null;
  mode: 'stripe' | 'unavailable';
}

export interface PlanLimitDetailsDto {
  resource: BillingResource;
  currentUsage: number;
  limit: number;
  currentPlan: WorkspacePlan;
  recommendedPlan: WorkspacePlan;
}
