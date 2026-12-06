import { ArrowDown, ArrowUp, Plus, RefreshCw, Sliders, Sparkles, Trash2 } from 'lucide-react';
import { useState, type SubmitEvent } from 'react';
import {
  CUSTOM_FIELD_TYPES,
  LEAD_SCORING_FIELDS,
  LEAD_SCORING_OPERATORS,
  LEAD_STAGE_COLORS,
  type CustomFieldDto,
  type CustomFieldType,
  type LeadScoringRuleDto,
  type LeadStageColor,
  type PipelineStageDto,
} from '../../shared';
import {
  useCreateCustomFieldMutation,
  useCreatePipelineStageMutation,
  useCreateScoringRuleMutation,
  useDeleteCustomFieldMutation,
  useDeletePipelineStageMutation,
  useDeleteScoringRuleMutation,
  useRecalculateLeadScoresMutation,
  useReorderPipelineStagesMutation,
  useUpdateScoringRuleMutation,
} from '../../hooks/use-leads';
import { cn } from '../../utils/cn';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Select } from '@/components/ui';
import { getStageColorClasses } from './leads-utils';

export interface PipelineConfigViewProps {
  stages: readonly PipelineStageDto[];
  customFields: readonly CustomFieldDto[];
  scoringRules: readonly LeadScoringRuleDto[];
  canManage: boolean;
}

export function PipelineConfigView({
  stages,
  customFields,
  scoringRules,
  canManage,
}: PipelineConfigViewProps) {
  const [stageName, setStageName] = useState('');
  const [stageColor, setStageColor] = useState<LeadStageColor>(LEAD_STAGE_COLORS.INDIGO);
  const [stageOutcome, setStageOutcome] = useState<'open' | 'won' | 'lost'>('open');

  const [fieldName, setFieldName] = useState('');
  const [fieldType, setFieldType] = useState<CustomFieldType>(CUSTOM_FIELD_TYPES.TEXT);
  const [fieldOptions, setFieldOptions] = useState('');
  const [fieldRequired, setFieldRequired] = useState(false);

  const [ruleName, setRuleName] = useState('');
  const [ruleField, setRuleField] = useState<string>(LEAD_SCORING_FIELDS.COMPANY);
  const [ruleOperator, setRuleOperator] = useState<
    (typeof LEAD_SCORING_OPERATORS)[keyof typeof LEAD_SCORING_OPERATORS]
  >(LEAD_SCORING_OPERATORS.EXISTS);
  const [ruleValue, setRuleValue] = useState('');
  const [rulePoints, setRulePoints] = useState('15');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const createStage = useCreatePipelineStageMutation();
  const reorderStages = useReorderPipelineStagesMutation();
  const deleteStage = useDeletePipelineStageMutation();
  const createField = useCreateCustomFieldMutation();
  const deleteField = useDeleteCustomFieldMutation();
  const createRule = useCreateScoringRuleMutation();
  const updateRule = useUpdateScoringRuleMutation();
  const deleteRule = useDeleteScoringRuleMutation();
  const recalculateScores = useRecalculateLeadScoresMutation();

  const orderedStages = [...stages].sort((a, b) => a.position - b.position);

  const handleMoveOrder = (index: number, delta: -1 | 1) => {
    const nextIndex = index + delta;
    if (nextIndex < 0 || nextIndex >= orderedStages.length) {
      return;
    }
    const ids = orderedStages.map((s) => s.id);
    const currentId = ids[index];
    const swapId = ids[nextIndex];
    if (!currentId || !swapId) {
      return;
    }
    ids[index] = swapId;
    ids[nextIndex] = currentId;
    reorderStages.mutate(ids);
  };

  const handleAddStage = async (event: SubmitEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    try {
      await createStage.mutateAsync({
        name: stageName.trim(),
        color: stageColor,
        isWon: stageOutcome === 'won',
        isLost: stageOutcome === 'lost',
      });
      setStageName('');
      setStageOutcome('open');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to create pipeline stage');
    }
  };

  const handleAddField = async (event: SubmitEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    try {
      const parsedOptions =
        fieldType === CUSTOM_FIELD_TYPES.SELECT
          ? fieldOptions
              .split(',')
              .map((o) => o.trim())
              .filter(Boolean)
          : [];
      await createField.mutateAsync({
        name: fieldName.trim(),
        fieldType,
        options: parsedOptions,
        isRequired: fieldRequired,
      });
      setFieldName('');
      setFieldOptions('');
      setFieldRequired(false);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to create custom field');
    }
  };

  const handleAddRule = async (event: SubmitEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    try {
      await createRule.mutateAsync({
        name: ruleName.trim(),
        field: ruleField,
        operator: ruleOperator,
        value: ruleOperator === LEAD_SCORING_OPERATORS.EXISTS ? null : ruleValue.trim() || null,
        points: Number(rulePoints) || 10,
      });
      setRuleName('');
      setRuleValue('');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to create scoring rule');
    }
  };

  return (
    <div className="space-y-6 text-xs">
      {errorMessage ? (
        <p
          className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-danger"
          role="alert"
        >
          {errorMessage}
        </p>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <Sliders className="h-4 w-4 text-accent" />
            <span>Pipeline Stages ({orderedStages.length})</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-2">
            {orderedStages.map((stage, idx) => {
              const colors = getStageColorClasses(stage.color);
              return (
                <div
                  key={stage.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-bg-tertiary px-3 py-2"
                >
                  <div className="flex items-center gap-2">
                    <span className={cn('h-2.5 w-2.5 rounded-full', colors.dot)} />
                    <span className="font-semibold text-text-primary">{stage.name}</span>
                    {stage.isDefault ? <Badge variant="info">Default</Badge> : null}
                    {stage.isWon ? <Badge variant="success">Won</Badge> : null}
                    {stage.isLost ? <Badge variant="danger">Lost</Badge> : null}
                    <span className="text-[11px] text-text-muted">
                      ({stage.leadCount ?? 0} leads)
                    </span>
                  </div>

                  {canManage ? (
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Move ${stage.name} up`}
                        disabled={idx === 0}
                        onClick={() => {
                          handleMoveOrder(idx, -1);
                        }}
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Move ${stage.name} down`}
                        disabled={idx === orderedStages.length - 1}
                        onClick={() => {
                          handleMoveOrder(idx, 1);
                        }}
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Delete stage ${stage.name}`}
                        onClick={() => {
                          void deleteStage.mutateAsync(stage.id).catch((err: unknown) => {
                            setErrorMessage(
                              err instanceof Error ? err.message : 'Cannot delete stage',
                            );
                          });
                        }}
                        className="text-danger hover:bg-danger/10"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>

          {canManage ? (
            <form
              onSubmit={(event) => {
                void handleAddStage(event);
              }}
              className="grid grid-cols-1 gap-2 border-t border-border pt-3 sm:grid-cols-4"
            >
              <Input
                inputSize="sm"
                placeholder="New stage name..."
                value={stageName}
                onChange={(e) => {
                  setStageName(e.target.value);
                }}
                required
              />
              <Select
                selectSize="sm"
                aria-label="Stage color"
                value={stageColor}
                onChange={(e) => {
                  setStageColor(e.target.value as LeadStageColor);
                }}
              >
                {Object.values(LEAD_STAGE_COLORS).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
              <Select
                selectSize="sm"
                aria-label="Stage outcome"
                value={stageOutcome}
                onChange={(e) => {
                  setStageOutcome(e.target.value as 'open' | 'won' | 'lost');
                }}
              >
                <option value="open">Active / Open</option>
                <option value="won">Closed Won</option>
                <option value="lost">Closed Lost</option>
              </Select>
              <Button type="submit" size="sm" disabled={createStage.isPending}>
                <Plus className="h-3.5 w-3.5" />
                <span>Add Stage</span>
              </Button>
            </form>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Custom Lead Fields ({customFields.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {customFields.length === 0 ? (
            <p className="text-text-muted">No custom fields added yet.</p>
          ) : (
            <div className="space-y-2">
              {customFields.map((cf) => (
                <div
                  key={cf.id}
                  className="flex items-center justify-between rounded-md border border-border bg-bg-tertiary px-3 py-2"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-text-primary">{cf.name}</span>
                    <Badge variant="default">{cf.fieldType}</Badge>
                    <span className="font-mono text-[11px] text-text-muted">{cf.key}</span>
                    {cf.isRequired ? <Badge variant="warning">Required</Badge> : null}
                  </div>
                  {canManage ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Delete field ${cf.name}`}
                      onClick={() => {
                        deleteField.mutate(cf.id);
                      }}
                      className="text-danger hover:bg-danger/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  ) : null}
                </div>
              ))}
            </div>
          )}

          {canManage ? (
            <form
              onSubmit={(event) => {
                void handleAddField(event);
              }}
              className="grid grid-cols-1 gap-2 border-t border-border pt-3 sm:grid-cols-4"
            >
              <Input
                inputSize="sm"
                placeholder="Field label (e.g. Industry)"
                value={fieldName}
                onChange={(e) => {
                  setFieldName(e.target.value);
                }}
                required
              />
              <Select
                selectSize="sm"
                aria-label="Custom field type"
                value={fieldType}
                onChange={(e) => {
                  setFieldType(e.target.value as CustomFieldType);
                }}
              >
                {Object.values(CUSTOM_FIELD_TYPES).map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </Select>
              {fieldType === CUSTOM_FIELD_TYPES.SELECT ? (
                <Input
                  inputSize="sm"
                  placeholder="Options (SaaS, FinTech, ...)"
                  value={fieldOptions}
                  onChange={(e) => {
                    setFieldOptions(e.target.value);
                  }}
                />
              ) : (
                <label className="flex items-center gap-2 px-2 text-text-secondary">
                  <input
                    type="checkbox"
                    checked={fieldRequired}
                    onChange={(e) => {
                      setFieldRequired(e.target.checked);
                    }}
                  />
                  <span>Required field</span>
                </label>
              )}
              <Button type="submit" size="sm" disabled={createField.isPending}>
                <Plus className="h-3.5 w-3.5" />
                <span>Add Field</span>
              </Button>
            </form>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="mb-3 flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Sparkles className="h-4 w-4 text-accent" />
            <span>Lead Scoring Rules ({scoringRules.length})</span>
          </CardTitle>
          {canManage ? (
            <Button
              variant="secondary"
              size="sm"
              disabled={recalculateScores.isPending}
              onClick={() => {
                recalculateScores.mutate();
              }}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Recalculate All Scores</span>
            </Button>
          ) : null}
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-2">
            {scoringRules.map((rule) => (
              <div
                key={rule.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-bg-tertiary px-3 py-2"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    aria-label={`Toggle rule ${rule.name}`}
                    disabled={!canManage}
                    checked={rule.isActive}
                    onChange={(e) => {
                      updateRule.mutate({
                        id: rule.id,
                        data: { isActive: e.target.checked },
                      });
                    }}
                  />
                  <span className="font-semibold text-text-primary">{rule.name}</span>
                  <span className="text-[11px] text-text-muted">
                    ({rule.field} {rule.operator}
                    {rule.value ? ` "${rule.value}"` : ''})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant={rule.points >= 0 ? 'success' : 'danger'}>
                    {rule.points >= 0 ? `+${rule.points}` : rule.points} pts
                  </Badge>
                  {canManage ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Delete rule ${rule.name}`}
                      onClick={() => {
                        deleteRule.mutate(rule.id);
                      }}
                      className="text-danger hover:bg-danger/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  ) : null}
                </div>
              </div>
            ))}
          </div>

          {canManage ? (
            <form
              onSubmit={(event) => {
                void handleAddRule(event);
              }}
              className="grid grid-cols-1 gap-2 border-t border-border pt-3 sm:grid-cols-5"
            >
              <Input
                inputSize="sm"
                placeholder="Rule name"
                value={ruleName}
                onChange={(e) => {
                  setRuleName(e.target.value);
                }}
                required
              />
              <Select
                selectSize="sm"
                aria-label="Rule field"
                value={ruleField}
                onChange={(e) => {
                  setRuleField(e.target.value);
                }}
              >
                {Object.values(LEAD_SCORING_FIELDS).map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </Select>
              <Select
                selectSize="sm"
                aria-label="Rule operator"
                value={ruleOperator}
                onChange={(e) => {
                  setRuleOperator(
                    e.target
                      .value as (typeof LEAD_SCORING_OPERATORS)[keyof typeof LEAD_SCORING_OPERATORS],
                  );
                }}
              >
                {Object.values(LEAD_SCORING_OPERATORS).map((op) => (
                  <option key={op} value={op}>
                    {op}
                  </option>
                ))}
              </Select>
              <div className="flex gap-1.5">
                <Input
                  inputSize="sm"
                  placeholder="Target value"
                  disabled={ruleOperator === LEAD_SCORING_OPERATORS.EXISTS}
                  value={ruleValue}
                  onChange={(e) => {
                    setRuleValue(e.target.value);
                  }}
                />
                <Input
                  inputSize="sm"
                  type="number"
                  className="w-20"
                  aria-label="Points"
                  value={rulePoints}
                  onChange={(e) => {
                    setRulePoints(e.target.value);
                  }}
                />
              </div>
              <Button type="submit" size="sm" disabled={createRule.isPending}>
                <Plus className="h-3.5 w-3.5" />
                <span>Add Rule</span>
              </Button>
            </form>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
