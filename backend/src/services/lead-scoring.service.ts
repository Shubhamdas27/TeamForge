import {
  DEFAULT_LEAD_SCORING_RULES,
  LEAD_SCORING_FIELDS,
  LEAD_SCORING_OPERATORS,
  type CreateLeadScoringRuleInput,
  type CustomFieldValues,
  type LeadScoringOperator,
  type LeadScoringRuleDto,
  type UpdateLeadScoringRuleInput,
} from '../shared/index.js';
import { prisma } from '../lib/prisma.js';
import { NotFoundError } from '../utils/errors.js';

export interface ScoreableLeadData {
  source: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  title: string | null;
  estimatedValue: number;
  customFields: CustomFieldValues;
  manualScoreOverride: number | null;
}

export interface ScoreRuleDefinition {
  field: string;
  operator: string;
  value: string | null;
  points: number;
  isActive: boolean;
}

function toScoringRuleDto(row: {
  id: string;
  workspaceId: string;
  name: string;
  field: string;
  operator: string;
  value: string | null;
  points: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}): LeadScoringRuleDto {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    name: row.name,
    field: row.field,
    operator: row.operator as LeadScoringOperator,
    value: row.value,
    points: row.points,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function resolveScoreFieldValue(
  lead: ScoreableLeadData,
  field: string,
  activityCount: number,
): string | number | boolean | null {
  switch (field) {
    case LEAD_SCORING_FIELDS.SOURCE:
      return lead.source;
    case LEAD_SCORING_FIELDS.COMPANY:
      return lead.company;
    case LEAD_SCORING_FIELDS.EMAIL:
      return lead.email;
    case LEAD_SCORING_FIELDS.PHONE:
      return lead.phone;
    case LEAD_SCORING_FIELDS.TITLE:
      return lead.title;
    case LEAD_SCORING_FIELDS.ESTIMATED_VALUE:
      return lead.estimatedValue;
    case LEAD_SCORING_FIELDS.ACTIVITY_COUNT:
      return activityCount;
    default: {
      if (field.startsWith('custom:')) {
        const key = field.slice('custom:'.length);
        return lead.customFields[key] ?? null;
      }
      return null;
    }
  }
}

function matchesRule(
  fieldValue: string | number | boolean | null,
  operator: string,
  targetValue: string | null,
): boolean {
  if (operator === LEAD_SCORING_OPERATORS.EXISTS) {
    if (fieldValue === null) {
      return false;
    }
    if (typeof fieldValue === 'string') {
      return fieldValue.trim().length > 0;
    }
    if (typeof fieldValue === 'number') {
      return Number.isFinite(fieldValue) && fieldValue > 0;
    }
    return fieldValue;
  }

  if (fieldValue === null) {
    return false;
  }

  if (operator === LEAD_SCORING_OPERATORS.GTE) {
    const threshold = Number(targetValue ?? '');
    const numeric = typeof fieldValue === 'number' ? fieldValue : Number(fieldValue);
    return Number.isFinite(threshold) && Number.isFinite(numeric) && numeric >= threshold;
  }

  const normalizedActual = String(fieldValue).trim().toLowerCase();
  const normalizedTarget = (targetValue ?? '').trim().toLowerCase();

  switch (operator) {
    case LEAD_SCORING_OPERATORS.EQUALS:
      return normalizedActual === normalizedTarget;
    case LEAD_SCORING_OPERATORS.CONTAINS:
      return normalizedTarget.length > 0 && normalizedActual.includes(normalizedTarget);
    case LEAD_SCORING_OPERATORS.IN: {
      const options = normalizedTarget
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
      return options.includes(normalizedActual);
    }
    default:
      return false;
  }
}

export function computeLeadScore(
  lead: ScoreableLeadData,
  rules: readonly ScoreRuleDefinition[],
  activityCount = 0,
): number {
  if (lead.manualScoreOverride !== null) {
    return Math.max(0, Math.round(lead.manualScoreOverride));
  }

  let total = 0;
  for (const rule of rules) {
    if (!rule.isActive) {
      continue;
    }
    const fieldValue = resolveScoreFieldValue(lead, rule.field, activityCount);
    if (matchesRule(fieldValue, rule.operator, rule.value)) {
      total += rule.points;
    }
  }

  return Math.max(0, Math.round(total));
}

export async function ensureDefaultScoringRules(workspaceId: string): Promise<void> {
  const count = await prisma.leadScoringRule.count({
    where: { workspaceId, deletedAt: null },
  });
  if (count > 0) {
    return;
  }

  await prisma.leadScoringRule.createMany({
    data: DEFAULT_LEAD_SCORING_RULES.map((rule) => ({
      workspaceId,
      name: rule.name,
      field: rule.field,
      operator: rule.operator,
      value: rule.value,
      points: rule.points,
      isActive: true,
    })),
  });
}

export async function getActiveScoringRuleDefinitions(
  workspaceId: string,
): Promise<LeadScoringRuleDto[]> {
  await ensureDefaultScoringRules(workspaceId);
  const rows = await prisma.leadScoringRule.findMany({
    where: { workspaceId, deletedAt: null },
    orderBy: [{ createdAt: 'asc' }],
  });
  return rows.map(toScoringRuleDto);
}

export async function listScoringRules(workspaceId: string): Promise<LeadScoringRuleDto[]> {
  return getActiveScoringRuleDefinitions(workspaceId);
}

export async function createScoringRule(
  workspaceId: string,
  input: CreateLeadScoringRuleInput,
): Promise<LeadScoringRuleDto> {
  await ensureDefaultScoringRules(workspaceId);
  const created = await prisma.leadScoringRule.create({
    data: {
      workspaceId,
      name: input.name,
      field: input.field,
      operator: input.operator,
      value: input.value ?? null,
      points: input.points,
      isActive: input.isActive ?? true,
    },
  });

  return toScoringRuleDto(created);
}

export async function updateScoringRule(
  workspaceId: string,
  ruleId: string,
  input: UpdateLeadScoringRuleInput,
): Promise<LeadScoringRuleDto> {
  const existing = await prisma.leadScoringRule.findFirst({
    where: { id: ruleId, workspaceId, deletedAt: null },
    select: { id: true },
  });
  if (!existing) {
    throw new NotFoundError('Lead scoring rule');
  }

  const updated = await prisma.leadScoringRule.update({
    where: { id: existing.id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.field !== undefined ? { field: input.field } : {}),
      ...(input.operator !== undefined ? { operator: input.operator } : {}),
      ...(input.value !== undefined ? { value: input.value } : {}),
      ...(input.points !== undefined ? { points: input.points } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    },
  });

  return toScoringRuleDto(updated);
}

export async function deleteScoringRule(workspaceId: string, ruleId: string): Promise<void> {
  const existing = await prisma.leadScoringRule.findFirst({
    where: { id: ruleId, workspaceId, deletedAt: null },
    select: { id: true },
  });
  if (!existing) {
    throw new NotFoundError('Lead scoring rule');
  }

  await prisma.leadScoringRule.update({
    where: { id: existing.id },
    data: { deletedAt: new Date() },
  });
}

function parseCustomFieldsRecord(raw: unknown): CustomFieldValues {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return {};
  }
  return raw as CustomFieldValues;
}

export async function recalculateWorkspaceLeadScores(
  workspaceId: string,
): Promise<{ updatedCount: number }> {
  const rules = await getActiveScoringRuleDefinitions(workspaceId);
  const leads = await prisma.lead.findMany({
    where: { workspaceId, deletedAt: null },
    select: {
      id: true,
      source: true,
      company: true,
      email: true,
      phone: true,
      title: true,
      estimatedValue: true,
      customFields: true,
      manualScoreOverride: true,
      score: true,
      _count: { select: { activities: true } },
    },
  });

  let updatedCount = 0;
  for (const lead of leads) {
    const nextScore = computeLeadScore(
      {
        source: lead.source,
        company: lead.company,
        email: lead.email,
        phone: lead.phone,
        title: lead.title,
        estimatedValue: lead.estimatedValue,
        customFields: parseCustomFieldsRecord(lead.customFields),
        manualScoreOverride: lead.manualScoreOverride,
      },
      rules,
      lead._count.activities,
    );

    if (nextScore !== lead.score) {
      await prisma.lead.update({
        where: { id: lead.id },
        data: { score: nextScore },
      });
      updatedCount += 1;
    }
  }

  return { updatedCount };
}
