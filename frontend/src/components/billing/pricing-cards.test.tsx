import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_BILLING_PLANS, WORKSPACE_PLANS, type PlanDto } from '@/shared';
import { PricingCards } from './pricing-cards';

afterEach(() => {
  cleanup();
});

const PLANS: readonly PlanDto[] = DEFAULT_BILLING_PLANS.map((plan, idx) => ({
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

describe('PricingCards', () => {
  it('highlights active plan and invokes onSelectPlan for admins', () => {
    const onSelectPlan = vi.fn();
    render(
      <PricingCards
        plans={PLANS}
        currentPlanSlug={WORKSPACE_PLANS.FREE}
        canManageBilling
        isSubmittingPlan={null}
        onSelectPlan={onSelectPlan}
      />,
    );

    expect(screen.getByText('Current Plan')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Active Plan' })).toBeDisabled();

    const upgradeProBtn = screen.getByRole('button', { name: 'Upgrade to Pro' });
    fireEvent.click(upgradeProBtn);
    expect(onSelectPlan).toHaveBeenCalledWith(WORKSPACE_PLANS.PRO);
  });

  it('disables plan switches when user lacks WORKSPACE_BILLING permission', () => {
    render(
      <PricingCards
        plans={PLANS}
        currentPlanSlug={WORKSPACE_PLANS.FREE}
        canManageBilling={false}
        isSubmittingPlan={null}
        onSelectPlan={vi.fn()}
      />,
    );

    const adminBtns = screen.getAllByRole('button', { name: 'Admin Required' });
    expect(adminBtns).toHaveLength(2);
    for (const btn of adminBtns) {
      expect(btn).toBeDisabled();
    }
  });
});
