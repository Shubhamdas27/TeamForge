import {
  LEAD_ACTIVITY_TYPES,
  LEAD_SOURCES,
  NOTIFICATION_TYPES,
  type CreateLeadActivityInput,
  type CreateLeadInput,
  type CustomFieldDto,
  type CustomFieldValues,
  type ImportLeadsCsvInput,
  type LeadActivityDto,
  type LeadActivityType,
  type LeadAnalyticsDto,
  type LeadDetailDto,
  type LeadDto,
  type LeadImportErrorDto,
  type LeadImportResultDto,
  type LeadPipelineResponseDto,
  type LeadSource,
  type LeadSourceBreakdownDto,
  type LeadStageColor,
  type ListLeadsQuery,
  type MoveLeadStageInput,
  type PaginationMeta,
  type PipelineQuery,
  type PipelineStageDto,
  type StageAnalyticsItemDto,
  type UpdateLeadInput,
} from '../shared/index.js';
import { type Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { BadRequestError, NotFoundError } from '../utils/errors.js';
import { notifyLeadAssigned } from './email.service.js';
import { dispatchMemberNotificationsSafe } from './notifications.service.js';
import { hrPersonInclude, toHrPersonDto } from './hr-scope.js';
import { computeLeadScore, getActiveScoringRuleDefinitions } from './lead-scoring.service.js';
import {
  ensureDefaultPipelineStages,
  listCustomFields,
  listPipelineStages,
} from './pipeline-config.service.js';

const leadInclude = {
  stage: {
    select: {
      id: true,
      name: true,
      color: true,
      position: true,
      isWon: true,
      isLost: true,
    },
  },
  assignee: { include: hrPersonInclude },
} as const;

interface LeadRowShape {
  id: string;
  workspaceId: string;
  name: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  title: string | null;
  source: string;
  estimatedValue: number;
  currency: string;
  stageId: string;
  position: number;
  assigneeId: string | null;
  score: number;
  manualScoreOverride: number | null;
  customFields: unknown;
  notes: string | null;
  stageEnteredAt: Date;
  wonAt: Date | null;
  lostAt: Date | null;
  lostReason: string | null;
  createdById: string | null;
  createdAt: Date;
  updatedAt: Date;
  stage: {
    id: string;
    name: string;
    color: string;
  };
  assignee: {
    id: string;
    user: {
      id: string;
      firstName: string | null;
      lastName: string | null;
      email: string;
      avatarUrl: string | null;
    };
  } | null;
}

function parseCustomFields(raw: unknown): CustomFieldValues {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return {};
  }
  return raw as CustomFieldValues;
}

function parseMetadata(raw: unknown): Record<string, unknown> {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return {};
  }
  return raw as Record<string, unknown>;
}

function toLeadDto(row: LeadRowShape): LeadDto {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    name: row.name,
    email: row.email,
    phone: row.phone,
    company: row.company,
    title: row.title,
    source: row.source as LeadSource,
    estimatedValue: row.estimatedValue,
    currency: row.currency,
    stageId: row.stageId,
    stageName: row.stage.name,
    stageColor: row.stage.color as LeadStageColor,
    position: row.position,
    assigneeId: row.assigneeId,
    assignee: row.assignee ? toHrPersonDto(row.assignee) : null,
    score: row.score,
    manualScoreOverride: row.manualScoreOverride,
    customFields: parseCustomFields(row.customFields),
    notes: row.notes,
    stageEnteredAt: row.stageEnteredAt.toISOString(),
    wonAt: row.wonAt ? row.wonAt.toISOString() : null,
    lostAt: row.lostAt ? row.lostAt.toISOString() : null,
    lostReason: row.lostReason,
    createdById: row.createdById,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toLeadActivityDto(row: {
  id: string;
  workspaceId: string;
  leadId: string;
  actorId: string | null;
  type: string;
  content: string;
  metadata: unknown;
  createdAt: Date;
  updatedAt: Date;
  actor: {
    id: string;
    user: {
      id: string;
      firstName: string | null;
      lastName: string | null;
      email: string;
      avatarUrl: string | null;
    };
  } | null;
}): LeadActivityDto {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    leadId: row.leadId,
    actorId: row.actorId,
    actor: row.actor ? toHrPersonDto(row.actor) : null,
    type: row.type as LeadActivityType,
    content: row.content,
    metadata: parseMetadata(row.metadata),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function buildLeadWhere(
  workspaceId: string,
  filters: {
    search?: string;
    stageId?: string;
    assigneeId?: string;
    source?: LeadSource;
    minScore?: number;
    maxScore?: number;
  },
): Prisma.LeadWhereInput {
  const scoreFilter: Prisma.IntFilter = {};
  if (filters.minScore !== undefined) {
    scoreFilter.gte = filters.minScore;
  }
  if (filters.maxScore !== undefined) {
    scoreFilter.lte = filters.maxScore;
  }

  return {
    workspaceId,
    deletedAt: null,
    ...(filters.stageId ? { stageId: filters.stageId } : {}),
    ...(filters.assigneeId ? { assigneeId: filters.assigneeId } : {}),
    ...(filters.source ? { source: filters.source } : {}),
    ...(filters.minScore !== undefined || filters.maxScore !== undefined
      ? { score: scoreFilter }
      : {}),
    ...(filters.search
      ? {
          OR: [
            { name: { contains: filters.search, mode: 'insensitive' } },
            { company: { contains: filters.search, mode: 'insensitive' } },
            { email: { contains: filters.search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };
}

async function resolveStageForLead(workspaceId: string, requestedStageId?: string) {
  await ensureDefaultPipelineStages(workspaceId);
  if (requestedStageId) {
    const found = await prisma.pipelineStage.findFirst({
      where: { id: requestedStageId, workspaceId, deletedAt: null },
    });
    if (!found) {
      throw new NotFoundError('Pipeline stage');
    }
    return found;
  }

  const defaultStage =
    (await prisma.pipelineStage.findFirst({
      where: { workspaceId, deletedAt: null, isDefault: true },
    })) ??
    (await prisma.pipelineStage.findFirst({
      where: { workspaceId, deletedAt: null },
      orderBy: [{ position: 'asc' }],
    }));

  if (!defaultStage) {
    throw new NotFoundError('Pipeline stage');
  }
  return defaultStage;
}

async function validateAssigneeMember(
  workspaceId: string,
  assigneeId: string | null | undefined,
): Promise<{ id: string; email: string; name: string } | null> {
  if (!assigneeId) {
    return null;
  }
  const member = await prisma.member.findFirst({
    where: { id: assigneeId, workspaceId, deletedAt: null },
    include: hrPersonInclude,
  });
  if (!member) {
    throw new BadRequestError('Assigned team member was not found in this workspace');
  }
  const dto = toHrPersonDto(member);
  return { id: member.id, email: dto.email, name: dto.name };
}

function validateRequiredCustomFields(
  definitions: readonly CustomFieldDto[],
  values: CustomFieldValues,
): void {
  for (const field of definitions) {
    if (!field.isRequired) {
      continue;
    }
    const raw = values[field.key];
    if (raw === undefined || raw === null || (typeof raw === 'string' && raw.trim().length === 0)) {
      throw new BadRequestError(`Custom field "${field.name}" is required`);
    }
  }
}

export async function getLeadsPipeline(
  workspaceId: string,
  query: PipelineQuery = {},
): Promise<LeadPipelineResponseDto> {
  const [stages, customFields, leads] = await Promise.all([
    listPipelineStages(workspaceId),
    listCustomFields(workspaceId),
    prisma.lead.findMany({
      where: buildLeadWhere(workspaceId, query),
      include: leadInclude,
      orderBy: [{ position: 'asc' }, { updatedAt: 'desc' }],
    }),
  ]);

  const leadDtos = leads.map(toLeadDto);
  const totalPipelineValue =
    Math.round(leadDtos.reduce((sum, item) => sum + item.estimatedValue, 0) * 100) / 100;

  return {
    stages,
    leads: leadDtos,
    customFields,
    totalLeads: leadDtos.length,
    totalPipelineValue,
  };
}

export async function listLeadsPaginated(
  workspaceId: string,
  query: ListLeadsQuery,
): Promise<{ items: LeadDto[]; meta: PaginationMeta }> {
  await ensureDefaultPipelineStages(workspaceId);
  const where = buildLeadWhere(workspaceId, query);
  const skip = (query.page - 1) * query.limit;

  const orderBy: Prisma.LeadOrderByWithRelationInput = {
    [query.sortBy]: query.sortOrder,
  };

  const [total, rows] = await Promise.all([
    prisma.lead.count({ where }),
    prisma.lead.findMany({
      where,
      include: leadInclude,
      orderBy: [orderBy],
      skip,
      take: query.limit,
    }),
  ]);

  return {
    items: rows.map(toLeadDto),
    meta: {
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.max(1, Math.ceil(total / query.limit)),
    },
  };
}

export async function getLeadDetail(workspaceId: string, leadId: string): Promise<LeadDetailDto> {
  const row = await prisma.lead.findFirst({
    where: { id: leadId, workspaceId, deletedAt: null },
    include: {
      ...leadInclude,
      activities: {
        where: { workspaceId },
        include: { actor: { include: hrPersonInclude } },
        orderBy: [{ createdAt: 'desc' }],
      },
    },
  });

  if (!row) {
    throw new NotFoundError('Lead');
  }

  return {
    ...toLeadDto(row),
    activities: row.activities.map(toLeadActivityDto),
  };
}

export async function createLead(
  workspaceId: string,
  creatorMemberId: string,
  input: CreateLeadInput,
): Promise<LeadDto> {
  const [stage, customFieldDefs, rules, assignee] = await Promise.all([
    resolveStageForLead(workspaceId, input.stageId),
    listCustomFields(workspaceId),
    getActiveScoringRuleDefinitions(workspaceId),
    validateAssigneeMember(workspaceId, input.assigneeId),
  ]);

  const customFields = input.customFields ?? {};
  validateRequiredCustomFields(customFieldDefs, customFields);

  const source = input.source ?? LEAD_SOURCES.MANUAL;
  const estimatedValue = input.estimatedValue ?? 0;
  const currency = (input.currency ?? 'USD').toUpperCase();
  const manualScoreOverride = input.manualScoreOverride ?? null;

  const score = computeLeadScore(
    {
      source,
      company: input.company ?? null,
      email: input.email ?? null,
      phone: input.phone ?? null,
      title: input.title ?? null,
      estimatedValue,
      customFields,
      manualScoreOverride,
    },
    rules,
    0,
  );

  const lastInStage = await prisma.lead.findFirst({
    where: { workspaceId, stageId: stage.id, deletedAt: null },
    orderBy: [{ position: 'desc' }],
    select: { position: true },
  });

  const now = new Date();
  const created = await prisma.$transaction(async (tx) => {
    const lead = await tx.lead.create({
      data: {
        workspaceId,
        name: input.name,
        email: input.email ?? null,
        phone: input.phone ?? null,
        company: input.company ?? null,
        title: input.title ?? null,
        source,
        estimatedValue,
        currency,
        stageId: stage.id,
        position: (lastInStage?.position ?? -1) + 1,
        assigneeId: assignee?.id ?? null,
        score,
        manualScoreOverride,
        customFields,
        notes: input.notes ?? null,
        stageEnteredAt: now,
        wonAt: stage.isWon ? now : null,
        lostAt: stage.isLost ? now : null,
        createdById: creatorMemberId,
      },
      include: leadInclude,
    });

    await tx.leadActivity.create({
      data: {
        workspaceId,
        leadId: lead.id,
        actorId: creatorMemberId,
        type: LEAD_ACTIVITY_TYPES.CREATED,
        content: `Lead created in stage "${stage.name}"`,
        metadata: {
          stageId: stage.id,
          stageName: stage.name,
          score,
        },
      },
    });

    return lead;
  });

  if (assignee && assignee.id !== creatorMemberId) {
    await notifyLeadAssigned({
      leadName: created.name,
      company: created.company,
      stageName: stage.name,
      assigneeName: assignee.name,
      assigneeEmail: assignee.email,
    });
    await dispatchMemberNotificationsSafe(workspaceId, [assignee.id], {
      type: NOTIFICATION_TYPES.LEAD_ASSIGNED,
      title: `Lead assigned: ${created.name}`,
      body: `${created.name} was added to "${stage.name}" and assigned to you.`,
      href: '/leads',
      skipEmail: true,
    });
  }

  return toLeadDto(created);
}

export async function updateLead(
  workspaceId: string,
  actorMemberId: string,
  leadId: string,
  input: UpdateLeadInput,
): Promise<LeadDto> {
  const existing = await prisma.lead.findFirst({
    where: { id: leadId, workspaceId, deletedAt: null },
    include: {
      ...leadInclude,
      _count: { select: { activities: true } },
    },
  });
  if (!existing) {
    throw new NotFoundError('Lead');
  }

  const [customFieldDefs, rules, nextAssignee] = await Promise.all([
    listCustomFields(workspaceId),
    getActiveScoringRuleDefinitions(workspaceId),
    input.assigneeId !== undefined
      ? validateAssigneeMember(workspaceId, input.assigneeId)
      : Promise.resolve(null),
  ]);

  const mergedCustomFields: CustomFieldValues = {
    ...parseCustomFields(existing.customFields),
    ...(input.customFields ?? {}),
  };
  validateRequiredCustomFields(customFieldDefs, mergedCustomFields);

  const nextSource = input.source ?? existing.source;
  const nextCompany = input.company !== undefined ? input.company : existing.company;
  const nextEmail = input.email !== undefined ? input.email : existing.email;
  const nextPhone = input.phone !== undefined ? input.phone : existing.phone;
  const nextTitle = input.title !== undefined ? input.title : existing.title;
  const nextEstimatedValue =
    input.estimatedValue !== undefined ? input.estimatedValue : existing.estimatedValue;
  const nextManualOverride =
    input.manualScoreOverride !== undefined
      ? input.manualScoreOverride
      : existing.manualScoreOverride;

  const nextScore = computeLeadScore(
    {
      source: nextSource,
      company: nextCompany,
      email: nextEmail,
      phone: nextPhone,
      title: nextTitle,
      estimatedValue: nextEstimatedValue,
      customFields: mergedCustomFields,
      manualScoreOverride: nextManualOverride,
    },
    rules,
    existing._count.activities,
  );

  const assigneeChanged =
    input.assigneeId !== undefined && input.assigneeId !== existing.assigneeId;

  const updated = await prisma.$transaction(async (tx) => {
    const lead = await tx.lead.update({
      where: { id: existing.id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.email !== undefined ? { email: input.email } : {}),
        ...(input.phone !== undefined ? { phone: input.phone } : {}),
        ...(input.company !== undefined ? { company: input.company } : {}),
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.source !== undefined ? { source: input.source } : {}),
        ...(input.estimatedValue !== undefined ? { estimatedValue: input.estimatedValue } : {}),
        ...(input.currency !== undefined ? { currency: input.currency.toUpperCase() } : {}),
        ...(input.assigneeId !== undefined ? { assigneeId: input.assigneeId } : {}),
        ...(input.manualScoreOverride !== undefined
          ? { manualScoreOverride: input.manualScoreOverride }
          : {}),
        ...(input.customFields !== undefined ? { customFields: mergedCustomFields } : {}),
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
        ...(input.lostReason !== undefined ? { lostReason: input.lostReason } : {}),
        score: nextScore,
      },
      include: leadInclude,
    });

    if (assigneeChanged) {
      await tx.leadActivity.create({
        data: {
          workspaceId,
          leadId: existing.id,
          actorId: actorMemberId,
          type: LEAD_ACTIVITY_TYPES.ASSIGNED,
          content: nextAssignee ? `Assigned lead to ${nextAssignee.name}` : 'Unassigned lead owner',
          metadata: { assigneeId: nextAssignee?.id ?? null },
        },
      });
    } else if (nextScore !== existing.score) {
      await tx.leadActivity.create({
        data: {
          workspaceId,
          leadId: existing.id,
          actorId: actorMemberId,
          type: LEAD_ACTIVITY_TYPES.SCORE_UPDATED,
          content: `Lead score updated from ${existing.score} to ${nextScore}`,
          metadata: { previousScore: existing.score, newScore: nextScore },
        },
      });
    } else {
      await tx.leadActivity.create({
        data: {
          workspaceId,
          leadId: existing.id,
          actorId: actorMemberId,
          type: LEAD_ACTIVITY_TYPES.FIELD_UPDATED,
          content: 'Updated lead details',
          metadata: {},
        },
      });
    }

    return lead;
  });

  if (assigneeChanged && nextAssignee && nextAssignee.id !== actorMemberId) {
    await notifyLeadAssigned({
      leadName: updated.name,
      company: updated.company,
      stageName: updated.stage.name,
      assigneeName: nextAssignee.name,
      assigneeEmail: nextAssignee.email,
    });
    await dispatchMemberNotificationsSafe(workspaceId, [nextAssignee.id], {
      type: NOTIFICATION_TYPES.LEAD_ASSIGNED,
      title: `Lead assigned: ${updated.name}`,
      body: `${updated.name} (${updated.stage.name}) was assigned to you.`,
      href: '/leads',
      skipEmail: true,
    });
  }

  return toLeadDto(updated);
}

export async function moveLeadStage(
  workspaceId: string,
  actorMemberId: string,
  leadId: string,
  input: MoveLeadStageInput,
): Promise<LeadDto> {
  const [existing, targetStage] = await Promise.all([
    prisma.lead.findFirst({
      where: { id: leadId, workspaceId, deletedAt: null },
      include: { stage: { select: { id: true, name: true } } },
    }),
    prisma.pipelineStage.findFirst({
      where: { id: input.stageId, workspaceId, deletedAt: null },
    }),
  ]);

  if (!existing) {
    throw new NotFoundError('Lead');
  }
  if (!targetStage) {
    throw new NotFoundError('Pipeline stage');
  }

  const stageChanged = existing.stageId !== targetStage.id;
  const now = new Date();
  const durationMs = stageChanged
    ? Math.max(0, now.getTime() - existing.stageEnteredAt.getTime())
    : 0;

  let nextPosition = input.position;
  if (nextPosition === undefined) {
    if (stageChanged) {
      const last = await prisma.lead.findFirst({
        where: { workspaceId, stageId: targetStage.id, deletedAt: null },
        orderBy: [{ position: 'desc' }],
        select: { position: true },
      });
      nextPosition = (last?.position ?? -1) + 1;
    } else {
      nextPosition = existing.position;
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    const lead = await tx.lead.update({
      where: { id: existing.id },
      data: {
        stageId: targetStage.id,
        position: nextPosition,
        ...(stageChanged
          ? {
              stageEnteredAt: now,
              wonAt: targetStage.isWon ? now : null,
              lostAt: targetStage.isLost ? now : null,
              lostReason: targetStage.isLost
                ? (input.lostReason ?? existing.lostReason ?? null)
                : null,
            }
          : input.lostReason !== undefined
            ? { lostReason: input.lostReason }
            : {}),
      },
      include: leadInclude,
    });

    if (stageChanged) {
      await tx.leadActivity.create({
        data: {
          workspaceId,
          leadId: existing.id,
          actorId: actorMemberId,
          type: LEAD_ACTIVITY_TYPES.STAGE_CHANGED,
          content: `Moved from ${existing.stage.name} to ${targetStage.name}`,
          metadata: {
            fromStageId: existing.stage.id,
            fromStageName: existing.stage.name,
            toStageId: targetStage.id,
            toStageName: targetStage.name,
            durationMs,
          },
        },
      });
    }

    return lead;
  });

  return toLeadDto(updated);
}

export async function deleteLead(workspaceId: string, leadId: string): Promise<void> {
  const existing = await prisma.lead.findFirst({
    where: { id: leadId, workspaceId, deletedAt: null },
    select: { id: true },
  });
  if (!existing) {
    throw new NotFoundError('Lead');
  }

  await prisma.lead.update({
    where: { id: existing.id },
    data: { deletedAt: new Date() },
  });
}

export async function listLeadActivities(
  workspaceId: string,
  leadId: string,
): Promise<LeadActivityDto[]> {
  const existing = await prisma.lead.findFirst({
    where: { id: leadId, workspaceId, deletedAt: null },
    select: { id: true },
  });
  if (!existing) {
    throw new NotFoundError('Lead');
  }

  const rows = await prisma.leadActivity.findMany({
    where: { workspaceId, leadId },
    include: { actor: { include: hrPersonInclude } },
    orderBy: [{ createdAt: 'desc' }],
  });

  return rows.map(toLeadActivityDto);
}

export async function addLeadActivity(
  workspaceId: string,
  actorMemberId: string,
  leadId: string,
  input: CreateLeadActivityInput,
): Promise<LeadActivityDto> {
  const existing = await prisma.lead.findFirst({
    where: { id: leadId, workspaceId, deletedAt: null },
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
  if (!existing) {
    throw new NotFoundError('Lead');
  }

  const rules = await getActiveScoringRuleDefinitions(workspaceId);
  const nextActivityCount = existing._count.activities + 1;
  const nextScore = computeLeadScore(
    {
      source: existing.source,
      company: existing.company,
      email: existing.email,
      phone: existing.phone,
      title: existing.title,
      estimatedValue: existing.estimatedValue,
      customFields: parseCustomFields(existing.customFields),
      manualScoreOverride: existing.manualScoreOverride,
    },
    rules,
    nextActivityCount,
  );

  const created = await prisma.$transaction(async (tx) => {
    const activity = await tx.leadActivity.create({
      data: {
        workspaceId,
        leadId: existing.id,
        actorId: actorMemberId,
        type: input.type,
        content: input.content,
        metadata: {},
      },
      include: { actor: { include: hrPersonInclude } },
    });

    if (nextScore !== existing.score) {
      await tx.lead.update({
        where: { id: existing.id },
        data: { score: nextScore },
      });
    }

    return activity;
  });

  return toLeadActivityDto(created);
}

export async function importLeadsBatch(
  workspaceId: string,
  actorMemberId: string,
  input: ImportLeadsCsvInput,
): Promise<LeadImportResultDto> {
  const [stages, rules] = await Promise.all([
    listPipelineStages(workspaceId),
    getActiveScoringRuleDefinitions(workspaceId),
  ]);

  if (stages.length === 0) {
    throw new BadRequestError('Workspace has no active pipeline stages');
  }

  const defaultStage =
    (input.defaultStageId ? stages.find((s) => s.id === input.defaultStageId) : undefined) ??
    stages.find((s) => s.isDefault) ??
    stages[0];

  if (!defaultStage) {
    throw new NotFoundError('Pipeline stage');
  }

  const assignee = await validateAssigneeMember(workspaceId, input.defaultAssigneeId);
  const stageByName = new Map(stages.map((s) => [s.name.trim().toLowerCase(), s]));

  const createdLeads: LeadDto[] = [];
  const errors: LeadImportErrorDto[] = [];
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  for (let idx = 0; idx < input.rows.length; idx += 1) {
    const row = input.rows[idx];
    const rowNumber = idx + 1;
    if (!row || row.name.trim().length < 2) {
      errors.push({ row: rowNumber, reason: 'Lead name must be at least 2 characters' });
      continue;
    }
    if (row.email && !emailRegex.test(row.email.trim())) {
      errors.push({ row: rowNumber, reason: `Invalid email "${row.email}"` });
      continue;
    }

    const matchedStage = row.stageName
      ? (stageByName.get(row.stageName.trim().toLowerCase()) ?? defaultStage)
      : defaultStage;
    const source = row.source ?? LEAD_SOURCES.CSV_IMPORT;
    const estimatedValue = row.estimatedValue ?? 0;
    const customFields = row.customFields ?? {};

    const score = computeLeadScore(
      {
        source,
        company: row.company ?? null,
        email: row.email ?? null,
        phone: row.phone ?? null,
        title: row.title ?? null,
        estimatedValue,
        customFields,
        manualScoreOverride: null,
      },
      rules,
      0,
    );

    const now = new Date();
    const saved = await prisma.$transaction(async (tx) => {
      const lead = await tx.lead.create({
        data: {
          workspaceId,
          name: row.name.trim(),
          email: row.email?.trim() || null,
          phone: row.phone?.trim() || null,
          company: row.company?.trim() || null,
          title: row.title?.trim() || null,
          source,
          estimatedValue,
          currency: 'USD',
          stageId: matchedStage.id,
          position: idx,
          assigneeId: assignee?.id ?? null,
          score,
          customFields,
          notes: row.notes?.trim() || null,
          stageEnteredAt: now,
          wonAt: matchedStage.isWon ? now : null,
          lostAt: matchedStage.isLost ? now : null,
          createdById: actorMemberId,
        },
        include: leadInclude,
      });

      await tx.leadActivity.create({
        data: {
          workspaceId,
          leadId: lead.id,
          actorId: actorMemberId,
          type: LEAD_ACTIVITY_TYPES.IMPORTED,
          content: `Imported via CSV into stage "${matchedStage.name}"`,
          metadata: { row: rowNumber, stageId: matchedStage.id },
        },
      });

      return lead;
    });

    createdLeads.push(toLeadDto(saved));
  }

  return {
    importedCount: createdLeads.length,
    skippedCount: errors.length,
    errors,
    leads: createdLeads,
  };
}

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function serializeLeadsToCsv(
  leads: readonly LeadDto[],
  customFields: readonly CustomFieldDto[],
): string {
  const baseHeaders = [
    'Name',
    'Email',
    'Phone',
    'Company',
    'Title',
    'Stage',
    'Source',
    'EstimatedValue',
    'Currency',
    'Score',
    'Assignee',
    'CreatedAt',
  ];
  const headers = [...baseHeaders, ...customFields.map((f) => f.name)];

  const lines = [headers.map((h) => escapeCsvCell(h)).join(',')];
  for (const lead of leads) {
    const baseValues: Array<string | number> = [
      lead.name,
      lead.email ?? '',
      lead.phone ?? '',
      lead.company ?? '',
      lead.title ?? '',
      lead.stageName,
      lead.source,
      lead.estimatedValue,
      lead.currency,
      lead.score,
      lead.assignee?.name ?? '',
      lead.createdAt,
    ];
    const customValues = customFields.map((f) => lead.customFields[f.key] ?? '');
    lines.push([...baseValues, ...customValues].map(escapeCsvCell).join(','));
  }

  return lines.join('\r\n');
}

export async function exportLeadsCsv(
  workspaceId: string,
  query: PipelineQuery = {},
): Promise<string> {
  const [customFields, rows] = await Promise.all([
    listCustomFields(workspaceId),
    prisma.lead.findMany({
      where: buildLeadWhere(workspaceId, query),
      include: leadInclude,
      orderBy: [{ createdAt: 'desc' }],
      take: 2000,
    }),
  ]);

  return serializeLeadsToCsv(rows.map(toLeadDto), customFields);
}

export function computePipelineAnalytics(
  stages: readonly PipelineStageDto[],
  leads: ReadonlyArray<{
    stageId: string;
    estimatedValue: number;
    score: number;
    source: string;
    stageEnteredAt: Date;
    wonAt: Date | null;
    lostAt: Date | null;
  }>,
  stageTransitionMetadata: ReadonlyArray<{ metadata: unknown }>,
  nowMs: number = Date.now(),
): LeadAnalyticsDto {
  const orderedStages = [...stages].sort((a, b) => a.position - b.position);
  const stageMap = new Map(orderedStages.map((s) => [s.id, s]));

  const durationsByStage = new Map<string, number[]>();
  const stageReachedCount = new Map<string, number>();

  for (const stage of orderedStages) {
    durationsByStage.set(stage.id, []);
    stageReachedCount.set(stage.id, 0);
  }

  for (const item of stageTransitionMetadata) {
    const meta = parseMetadata(item.metadata);
    const fromStageId = meta['fromStageId'];
    const durationMs = meta['durationMs'];
    if (typeof fromStageId === 'string' && typeof durationMs === 'number' && durationMs >= 0) {
      const bucket = durationsByStage.get(fromStageId);
      if (bucket) {
        bucket.push(durationMs);
      }
    }
  }

  let totalValue = 0;
  let wonValue = 0;
  let wonLeads = 0;
  let lostLeads = 0;
  let scoreSum = 0;

  const sourceBuckets = new Map<
    LeadSource,
    { count: number; totalValue: number; wonCount: number }
  >();

  for (const lead of leads) {
    totalValue += lead.estimatedValue;
    scoreSum += lead.score;

    const stage = stageMap.get(lead.stageId);
    if (stage?.isWon || lead.wonAt) {
      wonLeads += 1;
      wonValue += lead.estimatedValue;
    } else if (stage?.isLost || lead.lostAt) {
      lostLeads += 1;
    }

    const activeDwellMs = Math.max(0, nowMs - lead.stageEnteredAt.getTime());
    durationsByStage.get(lead.stageId)?.push(activeDwellMs);

    const src = (lead.source || LEAD_SOURCES.MANUAL) as LeadSource;
    const prevSource = sourceBuckets.get(src) ?? { count: 0, totalValue: 0, wonCount: 0 };
    prevSource.count += 1;
    prevSource.totalValue += lead.estimatedValue;
    if (stage?.isWon || lead.wonAt) {
      prevSource.wonCount += 1;
    }
    sourceBuckets.set(src, prevSource);

    if (stage) {
      stageReachedCount.set(stage.id, (stageReachedCount.get(stage.id) ?? 0) + 1);
    }
  }

  const totalLeads = leads.length;
  const openLeads = Math.max(0, totalLeads - wonLeads - lostLeads);
  const closedCount = wonLeads + lostLeads;
  const winRate =
    closedCount > 0
      ? Math.round((wonLeads / closedCount) * 1000) / 10
      : totalLeads > 0
        ? Math.round((wonLeads / totalLeads) * 1000) / 10
        : 0;

  // Funnel conversion: for non-lost pipeline stages at index i, compute share of total leads in stage >= i (excluding lost)
  const activePipelineLeads = leads.filter((l) => !stageMap.get(l.stageId)?.isLost);
  const stageAnalytics: StageAnalyticsItemDto[] = orderedStages.map((stage) => {
    const stageLeads = leads.filter((l) => l.stageId === stage.id);
    const stageValue =
      Math.round(stageLeads.reduce((sum, item) => sum + item.estimatedValue, 0) * 100) / 100;
    const durations = durationsByStage.get(stage.id) ?? [];
    const avgMs =
      durations.length > 0 ? durations.reduce((sum, val) => sum + val, 0) / durations.length : 0;
    const avgTimeHours = Math.round((avgMs / 3_600_000) * 10) / 10;

    let conversionRate = 0;
    if (totalLeads > 0) {
      if (stage.isLost) {
        conversionRate = Math.round((stageLeads.length / totalLeads) * 1000) / 10;
      } else {
        const progressedCount = activePipelineLeads.filter((l) => {
          const leadStage = stageMap.get(l.stageId);
          return (
            leadStage !== undefined && !leadStage.isLost && leadStage.position >= stage.position
          );
        }).length;
        conversionRate = Math.round((progressedCount / totalLeads) * 1000) / 10;
      }
    }

    return {
      stageId: stage.id,
      stageName: stage.name,
      stageColor: stage.color,
      position: stage.position,
      isWon: stage.isWon,
      isLost: stage.isLost,
      leadCount: stageLeads.length,
      totalValue: stageValue,
      conversionRate,
      avgTimeHours,
    };
  });

  const sources: LeadSourceBreakdownDto[] = Array.from(sourceBuckets.entries())
    .map(([source, data]) => ({
      source,
      count: data.count,
      totalValue: Math.round(data.totalValue * 100) / 100,
      wonCount: data.wonCount,
    }))
    .sort((a, b) => b.count - a.count);

  return {
    totalLeads,
    openLeads,
    wonLeads,
    lostLeads,
    winRate,
    totalPipelineValue: Math.round(totalValue * 100) / 100,
    wonValue: Math.round(wonValue * 100) / 100,
    avgLeadScore: totalLeads > 0 ? Math.round((scoreSum / totalLeads) * 10) / 10 : 0,
    stages: stageAnalytics,
    sources,
  };
}

export async function getPipelineAnalytics(workspaceId: string): Promise<LeadAnalyticsDto> {
  const stages = await listPipelineStages(workspaceId);
  const [leads, stageTransitions] = await Promise.all([
    prisma.lead.findMany({
      where: { workspaceId, deletedAt: null },
      select: {
        stageId: true,
        estimatedValue: true,
        score: true,
        source: true,
        stageEnteredAt: true,
        wonAt: true,
        lostAt: true,
      },
    }),
    prisma.leadActivity.findMany({
      where: { workspaceId, type: LEAD_ACTIVITY_TYPES.STAGE_CHANGED },
      select: { metadata: true },
    }),
  ]);

  return computePipelineAnalytics(stages, leads, stageTransitions);
}
