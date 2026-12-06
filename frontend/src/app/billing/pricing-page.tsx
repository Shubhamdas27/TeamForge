import { Link } from 'react-router-dom';
import {
  DEFAULT_BILLING_PLANS,
  PERMISSIONS,
  WORKSPACE_PLANS,
  type PlanDto,
  type WorkspacePlan,
} from '@/shared';
import { useState } from 'react';
import { Button, Skeleton } from '@/components/ui';
import { PricingCards } from '@/components/billing';
import {
  hasPermission,
  useCreateCheckoutMutation,
  useCurrentMemberQuery,
  useWorkspaceSubscriptionQuery,
} from '@/hooks';

const FALLBACK_PLANS: readonly PlanDto[] = DEFAULT_BILLING_PLANS.map((plan, index) => ({
  id: `pricing-fallback-${index}`,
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

export function PricingPage() {
  const { data: currentMember } = useCurrentMemberQuery();
  const { data: subscription, isLoading } = useWorkspaceSubscriptionQuery();
  const checkoutMutation = useCreateCheckoutMutation();
  const [submittingPlan, setSubmittingPlan] = useState<WorkspacePlan | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const canManageBilling = hasPermission(currentMember?.permissions, PERMISSIONS.WORKSPACE_BILLING);
  const plans = subscription?.availablePlans.length ? subscription.availablePlans : FALLBACK_PLANS;

  const handleSelectPlan = async (planSlug: WorkspacePlan): Promise<void> => {
    setStatusMessage(null);
    setSubmittingPlan(planSlug);
    try {
      const origin = window.location.origin;
      const result = await checkoutMutation.mutateAsync({
        planSlug,
        successUrl: `${origin}/settings/billing?checkout=success&plan=${planSlug}`,
        cancelUrl: `${origin}/pricing?checkout=canceled`,
      });
      if (result.mode === 'stripe' && result.checkoutUrl) {
        window.location.assign(result.checkoutUrl);
        return;
      }
      setStatusMessage(`Workspace updated to the ${planSlug.toUpperCase()} tier.`);
    } catch (error) {
      setStatusMessage(error instanceof Error ? error.message : 'Unable to start checkout');
    } finally {
      setSubmittingPlan(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-text-primary">Workspace Plans & Pricing</h2>
          <p className="text-sm text-text-secondary">
            Simple flat monthly billing per workspace—no per-seat surprises.
          </p>
        </div>

        <Link to="/settings/billing">
          <Button variant="secondary" size="sm">
            Billing & Usage Settings
          </Button>
        </Link>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="rounded-md border border-accent/40 bg-accent/10 p-3 text-xs text-text-primary"
        >
          {statusMessage}
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 w-full" />
          <Skeleton className="h-80 w-full" />
        </div>
      ) : (
        <PricingCards
          plans={plans}
          currentPlanSlug={subscription?.plan.slug ?? WORKSPACE_PLANS.FREE}
          canManageBilling={canManageBilling}
          isSubmittingPlan={submittingPlan}
          onSelectPlan={(slug) => {
            void handleSelectPlan(slug);
          }}
        />
      )}
    </div>
  );
}
