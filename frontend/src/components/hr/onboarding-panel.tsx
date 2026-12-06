import { useState } from 'react';
import { ClipboardCheck, Layers, Plus, Trash2, UserPlus } from 'lucide-react';
import type { MemberDetailDto, OnboardingChecklistDto } from '../../shared';
import {
  useDeleteOnboardingTemplateMutation,
  useToggleChecklistItemMutation,
} from '../../hooks/use-hr-suite';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Skeleton } from '@/components/ui';
import { getOnboardingBadgeVariant } from './hr-suite-utils';
import { AssignOnboardingModal, CreateOnboardingTemplateModal } from './onboarding-modals';

export interface OnboardingPanelProps {
  checklists: OnboardingChecklistDto[];
  isChecklistsLoading: boolean;
  templates: OnboardingChecklistDto[];
  members: MemberDetailDto[];
  currentMemberId: string | null;
  canManageHr: boolean;
}

export function OnboardingPanel({
  checklists,
  isChecklistsLoading,
  templates,
  members,
  currentMemberId,
  canManageHr,
}: OnboardingPanelProps) {
  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [assignTemplate, setAssignTemplate] = useState<OnboardingChecklistDto | null>(null);

  const toggleItem = useToggleChecklistItemMutation();
  const deleteTemplate = useDeleteOnboardingTemplateMutation();

  if (isChecklistsLoading && checklists.length === 0) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-36 w-full" />
        <Skeleton className="h-36 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <ClipboardCheck className="h-4 w-4 text-accent" />
          <h2 className="text-sm font-semibold text-text-primary">
            Assigned Onboarding Checklists ({checklists.length})
          </h2>
        </div>

        {checklists.length === 0 ? (
          <Card>
            <CardContent className="py-8 text-center text-xs text-text-muted">
              No active onboarding checklists assigned yet.
            </CardContent>
          </Card>
        ) : (
          checklists.map((checklist) => {
            const canToggle =
              canManageHr || (currentMemberId !== null && checklist.memberId === currentMemberId);

            return (
              <Card key={checklist.id}>
                <CardHeader className="mb-3 flex-row flex-wrap items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-sm">{checklist.title}</CardTitle>
                    <p className="mt-0.5 text-xs text-text-muted">
                      Assignee: {checklist.member?.name ?? 'Member'}
                      {checklist.startDate ? ` • Start: ${checklist.startDate}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-text-secondary">
                      {checklist.completedCount} / {checklist.totalCount} (
                      {checklist.completionPercentage}%)
                    </span>
                    <Badge variant={getOnboardingBadgeVariant(checklist.status)}>
                      {checklist.status.replace('_', ' ')}
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="space-y-3">
                  <progress
                    value={checklist.completedCount}
                    max={Math.max(1, checklist.totalCount)}
                    aria-label={`${checklist.title} progress`}
                    className="h-1.5 w-full overflow-hidden rounded-full bg-bg-tertiary accent-accent"
                  />

                  <div className="space-y-1.5">
                    {checklist.items.map((item) => (
                      <label
                        key={item.id}
                        className="flex cursor-pointer items-start justify-between gap-3 rounded-md border border-border bg-bg-tertiary px-3 py-2 text-xs hover:bg-bg-elevated"
                      >
                        <span className="flex items-start gap-2.5">
                          <input
                            type="checkbox"
                            checked={item.isCompleted}
                            disabled={!canToggle || toggleItem.isPending}
                            onChange={(event) => {
                              toggleItem.mutate({
                                itemId: item.id,
                                isCompleted: event.target.checked,
                              });
                            }}
                            className="mt-0.5 rounded border-border"
                          />
                          <span>
                            <span
                              className={
                                item.isCompleted
                                  ? 'line-through text-text-muted'
                                  : 'font-medium text-text-primary'
                              }
                            >
                              {item.title}
                            </span>
                            {item.description ? (
                              <span className="mt-0.5 block text-[11px] text-text-muted">
                                {item.description}
                              </span>
                            ) : null}
                          </span>
                        </span>

                        <span className="shrink-0 text-[11px] text-text-muted">
                          {item.category ? `${item.category} • ` : ''}Day +{item.dueDaysOffset}
                        </span>
                      </label>
                    ))}
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>

      {canManageHr ? (
        <Card>
          <CardHeader className="mb-3 flex-row flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-accent" />
              <CardTitle className="text-sm">Onboarding Templates ({templates.length})</CardTitle>
            </div>
            <Button
              size="sm"
              onClick={() => {
                setTemplateModalOpen(true);
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Create Template</span>
            </Button>
          </CardHeader>

          <CardContent className="space-y-2.5">
            {templates.length === 0 ? (
              <p className="py-4 text-center text-xs text-text-muted">
                Build reusable templates to assign checklists when new hires join.
              </p>
            ) : (
              templates.map((template) => (
                <div
                  key={template.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border bg-bg-tertiary px-3 py-2.5 text-xs"
                >
                  <div>
                    <div className="font-semibold text-text-primary">{template.title}</div>
                    <div className="text-[11px] text-text-muted">
                      {template.totalCount} checklist items
                      {template.description ? ` — ${template.description}` : ''}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        setAssignTemplate(template);
                      }}
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      <span>Assign</span>
                    </Button>
                    <button
                      type="button"
                      aria-label={`Delete ${template.title}`}
                      onClick={() => {
                        deleteTemplate.mutate(template.id);
                      }}
                      className="rounded p-1.5 text-text-muted hover:bg-danger/15 hover:text-danger"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      ) : null}

      <CreateOnboardingTemplateModal
        open={templateModalOpen}
        onClose={() => {
          setTemplateModalOpen(false);
        }}
      />

      {assignTemplate ? (
        <AssignOnboardingModal
          open={true}
          onClose={() => {
            setAssignTemplate(null);
          }}
          template={assignTemplate}
          members={members}
        />
      ) : null}
    </div>
  );
}
