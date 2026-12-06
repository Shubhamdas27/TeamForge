import { BILLING_RESOURCES, type BillingResource, type PlanDto } from '@/shared';

export function formatMonthlyPrice(monthlyPriceCents: number): string {
  if (monthlyPriceCents <= 0) {
    return '$0';
  }
  const dollars = monthlyPriceCents / 100;
  return Number.isInteger(dollars) ? `$${dollars}` : `$${dollars.toFixed(2)}`;
}

export function formatLimitLabel(value: number | null, noun: string): string {
  if (value === null) {
    return `Unlimited ${noun}`;
  }
  return `Up to ${value} ${noun}`;
}

export function getUsagePercentage(used: number, limit: number | null): number {
  if (limit === null || limit <= 0) {
    return 0;
  }
  return Math.min(100, Math.round((used / limit) * 100));
}

export function getUsageBarWidthClass(used: number, limit: number | null): string {
  const pct = getUsagePercentage(used, limit);
  if (pct >= 100) return 'w-full';
  if (pct >= 90) return 'w-11/12';
  if (pct >= 80) return 'w-5/6';
  if (pct >= 70) return 'w-3/4';
  if (pct >= 60) return 'w-3/5';
  if (pct >= 50) return 'w-1/2';
  if (pct >= 40) return 'w-2/5';
  if (pct >= 30) return 'w-1/3';
  if (pct >= 20) return 'w-1/5';
  if (pct > 0) return 'w-1/12';
  return 'w-0';
}

export const RESOURCE_DISPLAY_NAMES: Record<BillingResource, string> = {
  [BILLING_RESOURCES.MEMBERS]: 'Workspace Members',
  [BILLING_RESOURCES.CHANNELS]: 'Chat Channels',
  [BILLING_RESOURCES.LEADS]: 'CRM Leads',
  [BILLING_RESOURCES.PAGES]: 'Knowledge Base Pages',
};

export function getPlanResourceLimit(plan: PlanDto, resource: BillingResource): number | null {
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
