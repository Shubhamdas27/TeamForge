import type { BadgeVariant } from '@/components/ui';
import {
  ONBOARDING_STATUSES,
  REVIEW_CYCLE_STATUSES,
  type OnboardingStatus,
  type PayrollLineItemDto,
  type ReviewCycleStatus,
} from '../../shared';

export function formatCurrencyAmount(amount: number, currency = 'USD'): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.toUpperCase(),
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency.toUpperCase()} ${amount.toFixed(2)}`;
  }
}

export function computeNetPayPreview(
  baseSalary: number,
  allowances: readonly PayrollLineItemDto[],
  deductions: readonly PayrollLineItemDto[],
): number {
  const plus = allowances.reduce(
    (sum, item) => sum + (Number.isFinite(item.amount) ? item.amount : 0),
    0,
  );
  const minus = deductions.reduce(
    (sum, item) => sum + (Number.isFinite(item.amount) ? item.amount : 0),
    0,
  );
  return Math.max(0, Math.round((baseSalary + plus - minus) * 100) / 100);
}

export function getReviewCycleBadgeVariant(status: ReviewCycleStatus): BadgeVariant {
  switch (status) {
    case REVIEW_CYCLE_STATUSES.ACTIVE:
      return 'success';
    case REVIEW_CYCLE_STATUSES.DRAFT:
      return 'warning';
    case REVIEW_CYCLE_STATUSES.CLOSED:
      return 'default';
  }
}

export function getOnboardingBadgeVariant(status: OnboardingStatus): BadgeVariant {
  switch (status) {
    case ONBOARDING_STATUSES.COMPLETED:
      return 'success';
    case ONBOARDING_STATUSES.IN_PROGRESS:
      return 'info';
    case ONBOARDING_STATUSES.NOT_STARTED:
      return 'default';
  }
}
