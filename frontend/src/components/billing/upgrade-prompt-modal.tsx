import { AlertTriangle, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PERMISSIONS } from '@/shared';
import { isClerkConfigured } from '@/constants';
import { Badge, Button, Modal } from '@/components/ui';
import { hasPermission, useCurrentMemberQuery } from '@/hooks';
import { useBillingStore } from '@/stores';
import { RESOURCE_DISPLAY_NAMES } from './billing-utils';

function ClerkUpgradeActionLink({ onNavigate }: { onNavigate: () => void }) {
  const { data: currentMember } = useCurrentMemberQuery();
  const canManageBilling = hasPermission(currentMember?.permissions, PERMISSIONS.WORKSPACE_BILLING);

  return (
    <Link to={canManageBilling ? '/settings/billing' : '/pricing'} onClick={onNavigate}>
      <Button variant="primary" size="sm">
        {canManageBilling ? 'View Plans & Upgrade' : 'Compare Plans'}
        <ArrowUpRight className="h-3.5 w-3.5" />
      </Button>
    </Link>
  );
}

export function UpgradePromptModal() {
  const open = useBillingStore((state) => state.upgradeModalOpen);
  const limitMessage = useBillingStore((state) => state.limitMessage);
  const limitDetails = useBillingStore((state) => state.limitDetails);
  const closeUpgradePrompt = useBillingStore((state) => state.closeUpgradePrompt);
  const clerkReady = isClerkConfigured();

  return (
    <Modal
      open={open}
      onClose={closeUpgradePrompt}
      title="Plan Limit Reached"
      description="Upgrade your workspace subscription to unlock higher quotas and automation features."
      size="sm"
    >
      <div className="space-y-4">
        <div className="flex items-start gap-3 rounded-md border border-warning/40 bg-warning/10 p-3">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
          <div className="space-y-1 text-xs text-text-primary">
            <p className="font-medium">
              {limitMessage ??
                'Your workspace has reached the current plan quota for this resource.'}
            </p>
            {limitDetails && (
              <div className="flex flex-wrap items-center gap-2 pt-1 text-text-secondary">
                <Badge variant="default">
                  {RESOURCE_DISPLAY_NAMES[limitDetails.resource]}: {limitDetails.currentUsage} /{' '}
                  {limitDetails.limit}
                </Badge>
                <Badge variant="info">
                  Recommended: {limitDetails.recommendedPlan.toUpperCase()}
                </Badge>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2">
          <Button variant="secondary" size="sm" onClick={closeUpgradePrompt}>
            Dismiss
          </Button>
          {clerkReady ? (
            <ClerkUpgradeActionLink onNavigate={closeUpgradePrompt} />
          ) : (
            <Link to="/pricing" onClick={closeUpgradePrompt}>
              <Button variant="primary" size="sm">
                Compare Plans
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
          )}
        </div>
      </div>
    </Modal>
  );
}
