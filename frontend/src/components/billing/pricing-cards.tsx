import { Check, Sparkles } from 'lucide-react';
import { WORKSPACE_PLANS, type PlanDto, type WorkspacePlan } from '@/shared';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui';
import { cn } from '@/utils';
import { formatLimitLabel, formatMonthlyPrice } from './billing-utils';

export interface PricingCardsProps {
  plans: readonly PlanDto[];
  currentPlanSlug: WorkspacePlan;
  canManageBilling: boolean;
  isSubmittingPlan: WorkspacePlan | null;
  onSelectPlan: (planSlug: WorkspacePlan) => void;
}

export function PricingCards({
  plans,
  currentPlanSlug,
  canManageBilling,
  isSubmittingPlan,
  onSelectPlan,
}: PricingCardsProps) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      {plans.map((plan) => {
        const isCurrent = plan.slug === currentPlanSlug;
        const isPopular = plan.slug === WORKSPACE_PLANS.PRO;
        const isSubmitting = isSubmittingPlan === plan.slug;

        return (
          <Card
            key={plan.id}
            className={cn(
              'flex flex-col justify-between transition-colors',
              isPopular && 'border-accent ring-1 ring-accent/30',
            )}
          >
            <div>
              <CardHeader>
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="flex items-center gap-1.5 text-lg">
                    {isPopular && <Sparkles className="h-4 w-4 text-accent" />}
                    <span>{plan.name}</span>
                  </CardTitle>
                  {isCurrent ? (
                    <Badge variant="success">Current Plan</Badge>
                  ) : isPopular ? (
                    <Badge variant="info">Most Popular</Badge>
                  ) : null}
                </div>
                <CardDescription>{plan.description}</CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-bold text-text-primary">
                    {formatMonthlyPrice(plan.monthlyPriceCents)}
                  </span>
                  <span className="text-xs text-text-muted">/ workspace / month</span>
                </div>

                <div className="rounded-md bg-bg-secondary p-2.5 text-xs text-text-secondary space-y-1">
                  <p>{formatLimitLabel(plan.maxMembers, 'members')}</p>
                  <p>{formatLimitLabel(plan.maxChannels, 'channels')}</p>
                  <p>{formatLimitLabel(plan.maxLeads, 'CRM leads')}</p>
                  <p>{formatLimitLabel(plan.maxPages, 'wiki pages')}</p>
                </div>

                <ul className="space-y-2 text-xs text-text-secondary">
                  {plan.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </div>

            <div className="p-6 pt-0">
              <Button
                className="w-full"
                variant={isCurrent ? 'secondary' : isPopular ? 'primary' : 'secondary'}
                disabled={isCurrent || !canManageBilling || Boolean(isSubmittingPlan)}
                onClick={() => {
                  onSelectPlan(plan.slug);
                }}
              >
                {isCurrent
                  ? 'Active Plan'
                  : !canManageBilling
                    ? 'Admin Required'
                    : isSubmitting
                      ? 'Starting checkout...'
                      : plan.monthlyPriceCents === 0
                        ? 'Switch to Free'
                        : `Upgrade to ${plan.name}`}
              </Button>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
