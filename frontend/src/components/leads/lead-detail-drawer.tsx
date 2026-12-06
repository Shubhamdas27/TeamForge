import { CalendarClock, MessageSquarePlus, Trash2, X } from 'lucide-react';
import { useState, type SubmitEvent } from 'react';
import {
  LEAD_ACTIVITY_TYPES,
  LEAD_SOURCES,
  MANUAL_LEAD_ACTIVITY_TYPES,
  type CustomFieldDto,
  type CustomFieldValues,
  type LeadActivityType,
  type LeadSource,
  type MemberDetailDto,
  type PipelineStageDto,
} from '../../shared';
import {
  useAddLeadActivityMutation,
  useDeleteLeadMutation,
  useLeadDetailQuery,
  useMoveLeadStageMutation,
  useUpdateLeadMutation,
} from '../../hooks/use-leads';
import { formatUserName } from '../../utils/format';
import { Badge, Button, Input, Select, Skeleton } from '@/components/ui';
import { formatDealValue, getScoreBadgeVariant } from './leads-utils';

export interface LeadDetailDrawerProps {
  leadId: string | null;
  onClose: () => void;
  stages: readonly PipelineStageDto[];
  customFields: readonly CustomFieldDto[];
  members: readonly MemberDetailDto[];
  canWrite: boolean;
  canManage: boolean;
}

export function LeadDetailDrawer({
  leadId,
  onClose,
  stages,
  customFields,
  members,
  canWrite,
  canManage,
}: LeadDetailDrawerProps) {
  const { data: lead, isLoading } = useLeadDetailQuery(leadId);
  const updateLead = useUpdateLeadMutation();
  const moveStage = useMoveLeadStageMutation();
  const deleteLead = useDeleteLeadMutation();
  const addActivity = useAddLeadActivityMutation();

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [company, setCompany] = useState('');
  const [title, setTitle] = useState('');
  const [source, setSource] = useState<LeadSource>(LEAD_SOURCES.MANUAL);
  const [estimatedValue, setEstimatedValue] = useState('0');
  const [assigneeId, setAssigneeId] = useState('');
  const [manualScoreOverride, setManualScoreOverride] = useState('');
  const [customValues, setCustomValues] = useState<CustomFieldValues>({});
  const [activityType, setActivityType] = useState<(typeof MANUAL_LEAD_ACTIVITY_TYPES)[number]>(
    LEAD_ACTIVITY_TYPES.NOTE,
  );
  const [activityContent, setActivityContent] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!leadId) {
    return null;
  }

  const startEditing = () => {
    if (!lead) {
      return;
    }
    setName(lead.name);
    setEmail(lead.email ?? '');
    setPhone(lead.phone ?? '');
    setCompany(lead.company ?? '');
    setTitle(lead.title ?? '');
    setSource(lead.source);
    setEstimatedValue(String(lead.estimatedValue));
    setAssigneeId(lead.assigneeId ?? '');
    setManualScoreOverride(
      lead.manualScoreOverride !== null ? String(lead.manualScoreOverride) : '',
    );
    setCustomValues(lead.customFields);
    setErrorMessage(null);
    setEditing(true);
  };

  const handleSaveDetails = async (event: SubmitEvent) => {
    event.preventDefault();
    if (!lead) {
      return;
    }
    setErrorMessage(null);
    try {
      await updateLead.mutateAsync({
        id: lead.id,
        data: {
          name: name.trim(),
          email: email.trim() ? email.trim() : null,
          phone: phone.trim() ? phone.trim() : null,
          company: company.trim() ? company.trim() : null,
          title: title.trim() ? title.trim() : null,
          source,
          estimatedValue: Number(estimatedValue) || 0,
          assigneeId: assigneeId || null,
          manualScoreOverride: manualScoreOverride.trim() ? Number(manualScoreOverride) : null,
          customFields: customValues,
        },
      });
      setEditing(false);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to update lead');
    }
  };

  const handleAddActivity = async (event: SubmitEvent) => {
    event.preventDefault();
    if (!lead || !activityContent.trim()) {
      return;
    }
    setErrorMessage(null);
    try {
      await addActivity.mutateAsync({
        id: lead.id,
        data: { type: activityType, content: activityContent.trim() },
      });
      setActivityContent('');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to log activity');
    }
  };

  const handleDelete = async () => {
    if (!lead) {
      return;
    }
    await deleteLead.mutateAsync(lead.id);
    onClose();
  };

  const activityLabel = (type: LeadActivityType): string => type.replace('_', ' ');

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-black/40"
      role="dialog"
      aria-modal="true"
      aria-label="Lead detail drawer"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <aside className="flex h-full w-full max-w-lg flex-col border-l border-border bg-bg-secondary shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <div className="min-w-0">
            <h2 className="truncate text-base font-semibold text-text-primary">
              {lead?.name ?? 'Lead Details'}
            </h2>
            {lead?.company ? (
              <p className="truncate text-xs text-text-secondary">
                {lead.title ? `${lead.title} at ` : ''}
                {lead.company}
              </p>
            ) : null}
          </div>
          <div className="flex items-center gap-1.5">
            {lead && canManage ? (
              <Button
                variant="ghost"
                size="sm"
                aria-label="Delete lead"
                onClick={() => {
                  void handleDelete();
                }}
                className="text-danger hover:bg-danger/10"
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            ) : null}
            <Button variant="ghost" size="sm" aria-label="Close drawer" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5 text-xs">
          {isLoading || !lead ? (
            <div className="space-y-3">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-40 w-full" />
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-bg-tertiary p-3">
                <div className="flex items-center gap-2">
                  <Badge variant={getScoreBadgeVariant(lead.score)}>{lead.score} pts</Badge>
                  <span className="font-semibold text-text-primary">
                    {formatDealValue(lead.estimatedValue, lead.currency)}
                  </span>
                </div>

                {canWrite ? (
                  <Select
                    selectSize="sm"
                    aria-label="Current lead stage"
                    value={lead.stageId}
                    onChange={(event) => {
                      moveStage.mutate({
                        id: lead.id,
                        data: { stageId: event.target.value },
                      });
                    }}
                    className="w-40"
                  >
                    {stages.map((stage) => (
                      <option key={stage.id} value={stage.id}>
                        {stage.name}
                      </option>
                    ))}
                  </Select>
                ) : (
                  <Badge variant="info">{lead.stageName}</Badge>
                )}
              </div>

              {editing ? (
                <form
                  onSubmit={(event) => {
                    void handleSaveDetails(event);
                  }}
                  className="space-y-3 rounded-lg border border-border bg-bg-tertiary/50 p-3"
                >
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] text-text-muted">Name</label>
                      <Input
                        inputSize="sm"
                        value={name}
                        required
                        onChange={(e) => {
                          setName(e.target.value);
                        }}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-text-muted">Email</label>
                      <Input
                        inputSize="sm"
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                        }}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-text-muted">Phone</label>
                      <Input
                        inputSize="sm"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                        }}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-text-muted">Company</label>
                      <Input
                        inputSize="sm"
                        value={company}
                        onChange={(e) => {
                          setCompany(e.target.value);
                        }}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-text-muted">Title</label>
                      <Input
                        inputSize="sm"
                        value={title}
                        onChange={(e) => {
                          setTitle(e.target.value);
                        }}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-text-muted">
                        Deal Value (USD)
                      </label>
                      <Input
                        inputSize="sm"
                        type="number"
                        min="0"
                        value={estimatedValue}
                        onChange={(e) => {
                          setEstimatedValue(e.target.value);
                        }}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-text-muted">Source</label>
                      <Select
                        selectSize="sm"
                        value={source}
                        onChange={(e) => {
                          setSource(e.target.value as LeadSource);
                        }}
                      >
                        {Object.values(LEAD_SOURCES).map((src) => (
                          <option key={src} value={src}>
                            {src}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-text-muted">Assignee</label>
                      <Select
                        selectSize="sm"
                        value={assigneeId}
                        onChange={(e) => {
                          setAssigneeId(e.target.value);
                        }}
                      >
                        <option value="">Unassigned</option>
                        {members.map((m) => (
                          <option key={m.id} value={m.id}>
                            {formatUserName(m.user)}
                          </option>
                        ))}
                      </Select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] text-text-muted">
                      Manual Score Override (leave blank to auto-score)
                    </label>
                    <Input
                      inputSize="sm"
                      type="number"
                      min="0"
                      max="1000"
                      value={manualScoreOverride}
                      onChange={(e) => {
                        setManualScoreOverride(e.target.value);
                      }}
                    />
                  </div>

                  {customFields.length > 0 ? (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {customFields.map((cf) => (
                        <div key={cf.id}>
                          <label className="mb-1 block text-[11px] text-text-muted">
                            {cf.name}
                          </label>
                          <Input
                            inputSize="sm"
                            value={
                              customValues[cf.key] !== undefined && customValues[cf.key] !== null
                                ? String(customValues[cf.key])
                                : ''
                            }
                            onChange={(e) => {
                              setCustomValues((prev) => ({
                                ...prev,
                                [cf.key]: e.target.value,
                              }));
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  ) : null}

                  <div className="flex justify-end gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditing(false);
                      }}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" size="sm" disabled={updateLead.isPending}>
                      Save Changes
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="space-y-3 rounded-lg border border-border p-3.5">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-text-primary">Lead Information</h3>
                    {canWrite ? (
                      <Button variant="secondary" size="sm" onClick={startEditing}>
                        Edit Fields
                      </Button>
                    ) : null}
                  </div>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2">
                    <div>
                      <dt className="text-[11px] text-text-muted">Email</dt>
                      <dd className="text-text-primary">{lead.email ?? '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-text-muted">Phone</dt>
                      <dd className="text-text-primary">{lead.phone ?? '—'}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-text-muted">Source</dt>
                      <dd className="text-text-primary">{lead.source}</dd>
                    </div>
                    <div>
                      <dt className="text-[11px] text-text-muted">Owner</dt>
                      <dd className="text-text-primary">{lead.assignee?.name ?? 'Unassigned'}</dd>
                    </div>
                    {customFields.map((cf) => (
                      <div key={cf.id}>
                        <dt className="text-[11px] text-text-muted">{cf.name}</dt>
                        <dd className="text-text-primary">
                          {lead.customFields[cf.key] !== undefined &&
                          lead.customFields[cf.key] !== null &&
                          String(lead.customFields[cf.key]) !== ''
                            ? String(lead.customFields[cf.key])
                            : '—'}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}

              {errorMessage ? (
                <p className="text-xs text-danger" role="alert">
                  {errorMessage}
                </p>
              ) : null}

              {canWrite ? (
                <form
                  onSubmit={(event) => {
                    void handleAddActivity(event);
                  }}
                  className="space-y-2 rounded-lg border border-border bg-bg-tertiary/40 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1.5 font-semibold text-text-primary">
                      <MessageSquarePlus className="h-3.5 w-3.5 text-accent" />
                      Log Activity
                    </span>
                    <Select
                      selectSize="sm"
                      aria-label="Activity type"
                      value={activityType}
                      onChange={(e) => {
                        setActivityType(
                          e.target.value as (typeof MANUAL_LEAD_ACTIVITY_TYPES)[number],
                        );
                      }}
                      className="w-28"
                    >
                      {MANUAL_LEAD_ACTIVITY_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t.toUpperCase()}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <textarea
                    rows={2}
                    value={activityContent}
                    onChange={(e) => {
                      setActivityContent(e.target.value);
                    }}
                    placeholder="Record call summary, meeting notes, or email follow-up..."
                    required
                    className="w-full rounded-md border border-border bg-bg-secondary px-2.5 py-1.5 text-xs text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none"
                  />
                  <div className="flex justify-end">
                    <Button type="submit" size="sm" disabled={addActivity.isPending}>
                      Add Activity
                    </Button>
                  </div>
                </form>
              ) : null}

              <div className="space-y-2.5">
                <h3 className="flex items-center gap-1.5 font-semibold text-text-primary">
                  <CalendarClock className="h-3.5 w-3.5 text-accent" />
                  Activity Timeline ({lead.activities.length})
                </h3>
                {lead.activities.length === 0 ? (
                  <p className="text-text-muted">No recorded activities yet.</p>
                ) : (
                  <ul className="space-y-2">
                    {lead.activities.map((act) => (
                      <li
                        key={act.id}
                        className="rounded-md border border-border bg-bg-tertiary px-3 py-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant="default">{activityLabel(act.type)}</Badge>
                          <span className="text-[11px] text-text-muted">
                            {new Date(act.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <p className="mt-1.5 text-text-primary">{act.content}</p>
                        {act.actor ? (
                          <p className="mt-1 text-[11px] text-text-muted">By {act.actor.name}</p>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
