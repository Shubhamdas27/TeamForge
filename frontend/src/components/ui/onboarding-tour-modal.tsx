import { CheckCircle2, Compass } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from './badge';
import { Button } from './button';
import { Modal } from './modal';
import { useUiStore } from '@/stores';

interface TourStep {
  title: string;
  badge: string;
  description: string;
  ctaLabel: string;
  ctaPath: string;
}

const TOUR_STEPS: readonly TourStep[] = [
  {
    title: 'Organize Your Workspace & Roles',
    badge: 'Step 1 of 4',
    description:
      'Manage departments in the Team Tree, invite team members, and assign fine-grained RBAC roles from Workspace Settings.',
    ctaLabel: 'Open Roles & Settings',
    ctaPath: '/settings',
  },
  {
    title: 'Collaborate in Chat & HR Portal',
    badge: 'Step 2 of 4',
    description:
      'Discuss work in real-time channels and threads, approve time-off requests, track attendance, and manage onboarding checklists.',
    ctaLabel: 'Explore Team Chat',
    ctaPath: '/chat',
  },
  {
    title: 'Close Deals & Document Knowledge',
    badge: 'Step 3 of 4',
    description:
      'Track prospects across the drag-and-drop CRM Kanban pipeline and publish searchable docs with full version history.',
    ctaLabel: 'Open Leads Pipeline',
    ctaPath: '/leads',
  },
  {
    title: 'Monitor Plan Quotas & Shortcuts',
    badge: 'Step 4 of 4',
    description:
      'Check live member, channel, lead, and wiki usage in Billing Settings anytime. Press Cmd/Ctrl + / anywhere for keyboard shortcuts.',
    ctaLabel: 'View Plans & Billing',
    ctaPath: '/settings/billing',
  },
];

export function OnboardingTourModal() {
  const open = useUiStore((state) => state.tourOpen);
  const completeTour = useUiStore((state) => state.completeTour);
  const setTourOpen = useUiStore((state) => state.setTourOpen);
  const [stepIndex, setStepIndex] = useState(0);

  const currentStep = TOUR_STEPS[stepIndex] ?? TOUR_STEPS[0];
  if (!currentStep) {
    return null;
  }

  const isLastStep = stepIndex >= TOUR_STEPS.length - 1;

  const handleClose = (): void => {
    setTourOpen(false);
  };

  const handleFinish = (): void => {
    completeTour();
    setStepIndex(0);
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Welcome to TeamForge"
      description="Quick workspace walkthrough for admins and team members."
      size="sm"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Badge variant="info">{currentStep.badge}</Badge>
          <div className="flex items-center gap-1">
            {TOUR_STEPS.map((step, idx) => (
              <span
                key={step.title}
                className={
                  idx === stepIndex
                    ? 'h-1.5 w-4 rounded-full bg-accent'
                    : 'h-1.5 w-1.5 rounded-full bg-bg-tertiary'
                }
              />
            ))}
          </div>
        </div>

        <div className="rounded-md border border-border bg-bg-secondary p-4 space-y-2">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-accent" />
            <h3 className="text-sm font-semibold text-text-primary">{currentStep.title}</h3>
          </div>
          <p className="text-xs leading-relaxed text-text-secondary">{currentStep.description}</p>
          <div className="pt-1">
            <Link
              to={currentStep.ctaPath}
              onClick={handleClose}
              className="text-xs font-medium text-accent hover:underline"
            >
              {currentStep.ctaLabel} →
            </Link>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <Button variant="ghost" size="sm" onClick={handleFinish}>
            Skip Tour
          </Button>
          <div className="flex items-center gap-2">
            {stepIndex > 0 && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  setStepIndex((prev) => Math.max(0, prev - 1));
                }}
              >
                Back
              </Button>
            )}
            {isLastStep ? (
              <Button variant="primary" size="sm" onClick={handleFinish}>
                <CheckCircle2 className="h-3.5 w-3.5" />
                Finish Tour
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setStepIndex((prev) => Math.min(TOUR_STEPS.length - 1, prev + 1));
                }}
              >
                Next
              </Button>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}
