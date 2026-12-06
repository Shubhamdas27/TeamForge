import { CreditCard, ExternalLink, Receipt } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BILLING_RESOURCES,
  DEFAULT_BILLING_PLANS,
  PERMISSIONS,
  WORKSPACE_PLANS,
  type BillingResource,
  type PlanDto,
  type WorkspacePlan,
} from '@/shared';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Skeleton,
} from '@/components/ui';
import {
  hasPermission,
  useCreateBillingPortalMutation,
  useCreateCheckoutMutation,
  useCurrentMemberQuery,
  useWorkspaceSubscriptionQuery,
} from '@/hooks';
import { cn } from '@/utils';
import {
  formatMonthlyPrice,
  getPlanResourceLimit,
  getUsageBarWidthClass,
  getUsagePercentage,
  RESOURCE_DISPLAY_NAMES,
} from './billing-utils';
import { PricingCards } from './pricing-cards';

const FALLBACK_PLANS: readonly PlanDto[] = DEFAULT_BILLING_PLANS.map((plan, index) => ({
  id: `fallback-${index}`,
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

const USAGE_RESOURCES: readonly BillingResource[] = [
  BILLING_RESOURCES.MEMBERS,
  BILLING_RESOURCES.CHANNELS,
  BILLING_RESOURCES.LEADS,
  BILLING_RESOURCES.PAGES,
];

export function BillingSettingsPanel() {
  const { data: currentMember } = useCurrentMemberQuery();
  const { data: subscription, isLoading } = useWorkspaceSubscriptionQuery();
  const checkoutMutation = useCreateCheckoutMutation();
  const portalMutation = useCreateBillingPortalMutation();

  const [submittingPlan, setSubmittingPlan] = useState<WorkspacePlan | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'info' | 'error'; text: string } | null>(null);

  const canManageBilling = hasPermission(currentMember?.permissions, PERMISSIONS.WORKSPACE_BILLING);

  const plans = subscription?.availablePlans.length ? subscription.availablePlans : FALLBACK_PLANS;
  const activePlan = subscription?.plan ?? plans[0];

  const handleSelectPlan = async (planSlug: WorkspacePlan): Promise<void> => {
    setFeedback(null);
    setSubmittingPlan(planSlug);
    try {
      const origin = window.location.origin;
      const result = await checkoutMutation.mutateAsync({
        planSlug,
        successUrl: `${origin}/settings/billing?checkout=success&plan=${planSlug}`,
        cancelUrl: `${origin}/settings/billing?checkout=canceled`,
      });
      if (result.mode === 'stripe' && result.checkoutUrl) {
        window.location.assign(result.checkoutUrl);
        return;
      }
      setFeedback({
        type: 'info',
        text: `Workspace plan switched to ${planSlug.toUpperCase()} (local demo billing mode).`,
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Unable to start checkout session.',
      });
    } finally {
      setSubmittingPlan(null);
    }
  };

  const handleOpenPortal = async (): Promise<void> => {
    setFeedback(null);
    try {
      const result = await portalMutation.mutateAsync({
        returnUrl: `${window.location.origin}/settings/billing`,
      });
      if (result.mode === 'stripe' && result.portalUrl) {
        window.location.assign(result.portalUrl);
        return;
      }
      setFeedback({
        type: 'info',
        text: 'Stripe Customer Portal is available after completing a live Stripe checkout.',
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        text: error instanceof Error ? error.message : 'Unable to open Stripe billing portal.',
      });
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-32 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {feedback && (
        <div
          role="alert"
          className={cn(
            'rounded-md border p-3 text-xs',
            feedback.type === 'error'
              ? 'border-danger/40 bg-danger/10 text-danger'
              : 'border-accent/40 bg-accent/10 text-text-primary',
          )}
        >
          {feedback.text}
        </div>
      )}

      {activePlan && (
        <Card>
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <CardTitle>Subscription & Usage</CardTitle>
                <Badge variant={activePlan.slug === WORKSPACE_PLANS.FREE ? 'default' : 'success'}>
                  {activePlan.name} ({formatMonthlyPrice(activePlan.monthlyPriceCents)}/mo)
                </Badge>
                {subscription?.status && <Badge variant="info">{subscription.status}</Badge>}
              </div>
              <CardDescription>
                {subscription?.currentPeriodEnd
                  ? `Current billing cycle ends ${new Date(subscription.currentPeriodEnd).toLocaleDateString()}.`
                  : 'Flat monthly pricing per workspace.'}
              </CardDescription>
            </div>

            <div className="flex items-center gap-2">
              <Link to="/pricing">
                <Button variant="secondary" size="sm">
                  Compare Plans
                </Button>
              </Link>
              {canManageBilling && (
                <Button
                  variant="primary"
                  size="sm"
                  disabled={portalMutation.isPending}
                  onClick={() => {
                    void handleOpenPortal();
                  }}
                >
                  <CreditCard className="h-3.5 w-3.5" />
                  {portalMutation.isPending ? 'Opening Portal...' : 'Customer Portal'}
                </Button>
              )}
            </div>
          </CardHeader>

          <CardContent>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {USAGE_RESOURCES.map((resource) => {
                const used = subscription?.usage[resource] ?? 0;
                const limit = getPlanResourceLimit(activePlan, resource);
                const pct = getUsagePercentage(used, limit);

                return (
                  <div
                    key={resource}
                    className="rounded-md border border-border bg-bg-secondary p-3 space-y-2"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-text-primary">
                        {RESOURCE_DISPLAY_NAMES[resource]}
                      </span>
                      <span className="font-mono text-text-secondary">
                        {used} / {limit ?? '∞'}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-bg-tertiary">
                      <div
                        className={cn(
                          'h-full rounded-full transition-all',
                          pct >= 90 ? 'bg-danger' : 'bg-accent',
                          getUsageBarWidthClass(used, limit),
                        )}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      <PricingCards
        plans={plans}
        currentPlanSlug={activePlan?.slug ?? WORKSPACE_PLANS.FREE}
        canManageBilling={canManageBilling}
        isSubmittingPlan={submittingPlan}
        onSelectPlan={(planSlug) => {
          void handleSelectPlan(planSlug);
        }}
      />

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Receipt className="h-4 w-4 text-accent" />
            <span>Invoices & Receipts</span>
          </CardTitle>
          <CardDescription>Recent subscription payments for this workspace.</CardDescription>
        </CardHeader>
        <CardContent>
          {subscription?.invoices.length ? (
            <ul className="divide-y divide-border text-sm">
              {subscription.invoices.map((invoice) => (
                <li key={invoice.id} className="flex items-center justify-between gap-4 py-2.5">
                  <div>
                    <p className="font-medium text-text-primary">
                      {formatMonthlyPrice(invoice.amountPaidCents)} {invoice.currency.toUpperCase()}
                    </p>
                    <p className="text-xs text-text-muted">
                      {new Date(invoice.paidAt).toLocaleDateString()} • {invoice.status}
                    </p>
                  </div>
                  {invoice.invoiceUrl && (
                    <a
                      href={invoice.invoiceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline"
                    >
                      Receipt <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState
              title="No invoices recorded yet"
              description="Paid subscription invoices from Stripe will appear here automatically."
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
