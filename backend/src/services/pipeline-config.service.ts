import {
  CUSTOM_FIELD_TYPES,
  DEFAULT_PIPELINE_STAGES,
  LEAD_STAGE_COLORS,
  type CreateCustomFieldInput,
  type CreatePipelineStageInput,
  type CustomFieldDto,
  type CustomFieldType,
  type LeadStageColor,
  type PipelineStageDto,
  type ReorderPipelineStagesInput,
  type UpdateCustomFieldInput,
  type UpdatePipelineStageInput,
} from '../shared/index.js';
import { prisma } from '../lib/prisma.js';
import { BadRequestError, ConflictError, NotFoundError } from '../utils/errors.js';

function toSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function toFieldKey(value: string): string {
  const raw = value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 50);
  return /^[a-z]/.test(raw) ? raw : `field_${raw || 'custom'}`;
}

function toPipelineStageDto(
  row: {
    id: string;
    workspaceId: string;
    name: string;
    slug: string;
    color: string;
    position: number;
    isDefault: boolean;
    isWon: boolean;
    isLost: boolean;
    createdAt: Date;
    updatedAt: Date;
  },
  stats?: { leadCount: number; totalValue: number },
): PipelineStageDto {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    name: row.name,
    slug: row.slug,
    color: row.color as LeadStageColor,
    position: row.position,
    isDefault: row.isDefault,
    isWon: row.isWon,
    isLost: row.isLost,
    ...(stats ? { leadCount: stats.leadCount, totalValue: stats.totalValue } : {}),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function parseOptions(raw: unknown): string[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw.filter((item): item is string => typeof item === 'string');
}

function toCustomFieldDto(row: {
  id: string;
  workspaceId: string;
  name: string;
  key: string;
  fieldType: string;
  options: unknown;
  isRequired: boolean;
  position: number;
  createdAt: Date;
  updatedAt: Date;
}): CustomFieldDto {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    name: row.name,
    key: row.key,
    fieldType: row.fieldType as CustomFieldType,
    options: parseOptions(row.options),
    isRequired: row.isRequired,
    position: row.position,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function ensureDefaultPipelineStages(workspaceId: string): Promise<void> {
  const count = await prisma.pipelineStage.count({
    where: { workspaceId, deletedAt: null },
  });
  if (count > 0) {
    return;
  }

  await prisma.pipelineStage.createMany({
    data: DEFAULT_PIPELINE_STAGES.map((stage) => ({
      workspaceId,
      name: stage.name,
      slug: stage.slug,
      color: stage.color,
      position: stage.position,
      isDefault: stage.isDefault,
      isWon: stage.isWon,
      isLost: stage.isLost,
    })),
  });
}

export async function listPipelineStages(workspaceId: string): Promise<PipelineStageDto[]> {
  await ensureDefaultPipelineStages(workspaceId);

  const [stages, grouped] = await Promise.all([
    prisma.pipelineStage.findMany({
      where: { workspaceId, deletedAt: null },
      orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
    }),
    prisma.lead.groupBy({
      by: ['stageId'],
      where: { workspaceId, deletedAt: null },
      _count: { _all: true },
      _sum: { estimatedValue: true },
    }),
  ]);

  const statsMap = new Map(
    grouped.map((g) => [
      g.stageId,
      {
        leadCount: g._count._all,
        totalValue: Math.round((g._sum.estimatedValue ?? 0) * 100) / 100,
      },
    ]),
  );

  return stages.map((stage) =>
    toPipelineStageDto(stage, statsMap.get(stage.id) ?? { leadCount: 0, totalValue: 0 }),
  );
}

export async function createPipelineStage(
  workspaceId: string,
  input: CreatePipelineStageInput,
): Promise<PipelineStageDto> {
  await ensureDefaultPipelineStages(workspaceId);

  if (input.isWon && input.isLost) {
    throw new BadRequestError('A pipeline stage cannot be marked as both Won and Lost');
  }

  const slug = toSlug(input.name) || `stage-${Date.now()}`;
  const duplicate = await prisma.pipelineStage.findFirst({
    where: { workspaceId, slug, deletedAt: null },
    select: { id: true },
  });
  if (duplicate) {
    throw new ConflictError(`Pipeline stage "${input.name}" already exists`);
  }

  const last = await prisma.pipelineStage.findFirst({
    where: { workspaceId, deletedAt: null },
    orderBy: [{ position: 'desc' }],
    select: { position: true },
  });

  const created = await prisma.$transaction(async (tx) => {
    if (input.isDefault) {
      await tx.pipelineStage.updateMany({
        where: { workspaceId, deletedAt: null, isDefault: true },
        data: { isDefault: false },
      });
    }

    return tx.pipelineStage.create({
      data: {
        workspaceId,
        name: input.name,
        slug,
        color: input.color ?? LEAD_STAGE_COLORS.INDIGO,
        position: (last?.position ?? -1) + 1,
        isDefault: input.isDefault ?? false,
        isWon: input.isWon ?? false,
        isLost: input.isLost ?? false,
      },
    });
  });

  return toPipelineStageDto(created, { leadCount: 0, totalValue: 0 });
}

export async function updatePipelineStage(
  workspaceId: string,
  stageId: string,
  input: UpdatePipelineStageInput,
): Promise<PipelineStageDto> {
  const existing = await prisma.pipelineStage.findFirst({
    where: { id: stageId, workspaceId, deletedAt: null },
  });
  if (!existing) {
    throw new NotFoundError('Pipeline stage');
  }

  const nextWon = input.isWon ?? existing.isWon;
  const nextLost = input.isLost ?? existing.isLost;
  if (nextWon && nextLost) {
    throw new BadRequestError('A pipeline stage cannot be marked as both Won and Lost');
  }

  const nextSlug = input.name ? toSlug(input.name) || existing.slug : existing.slug;
  if (input.name && nextSlug !== existing.slug) {
    const duplicate = await prisma.pipelineStage.findFirst({
      where: { workspaceId, slug: nextSlug, deletedAt: null, id: { not: existing.id } },
      select: { id: true },
    });
    if (duplicate) {
      throw new ConflictError(`Pipeline stage "${input.name}" already exists`);
    }
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (input.isDefault) {
      await tx.pipelineStage.updateMany({
        where: { workspaceId, deletedAt: null, id: { not: existing.id } },
        data: { isDefault: false },
      });
    }

    return tx.pipelineStage.update({
      where: { id: existing.id },
      data: {
        ...(input.name !== undefined ? { name: input.name, slug: nextSlug } : {}),
        ...(input.color !== undefined ? { color: input.color } : {}),
        ...(input.isWon !== undefined ? { isWon: input.isWon } : {}),
        ...(input.isLost !== undefined ? { isLost: input.isLost } : {}),
        ...(input.isDefault !== undefined ? { isDefault: input.isDefault } : {}),
      },
    });
  });

  return toPipelineStageDto(updated);
}

export async function reorderPipelineStages(
  workspaceId: string,
  input: ReorderPipelineStagesInput,
): Promise<PipelineStageDto[]> {
  const activeStages = await prisma.pipelineStage.findMany({
    where: { workspaceId, deletedAt: null },
    select: { id: true },
    orderBy: [{ position: 'asc' }],
  });

  const activeSet = new Set(activeStages.map((s) => s.id));
  const uniqueIds = Array.from(new Set(input.stageIds)).filter((id) => activeSet.has(id));
  if (uniqueIds.length !== activeStages.length) {
    throw new BadRequestError('Reorder list must include every active workspace pipeline stage');
  }

  await prisma.$transaction(
    uniqueIds.map((id, position) =>
      prisma.pipelineStage.update({
        where: { id },
        data: { position },
      }),
    ),
  );

  return listPipelineStages(workspaceId);
}

export async function deletePipelineStage(workspaceId: string, stageId: string): Promise<void> {
  const activeCount = await prisma.pipelineStage.count({
    where: { workspaceId, deletedAt: null },
  });
  if (activeCount <= 1) {
    throw new ConflictError('Workspace must retain at least one active pipeline stage');
  }

  const existing = await prisma.pipelineStage.findFirst({
    where: { id: stageId, workspaceId, deletedAt: null },
    select: { id: true, isDefault: true },
  });
  if (!existing) {
    throw new NotFoundError('Pipeline stage');
  }

  const assignedLeadsCount = await prisma.lead.count({
    where: { workspaceId, stageId: existing.id, deletedAt: null },
  });
  if (assignedLeadsCount > 0) {
    throw new ConflictError('Move leads out of this stage before deleting it');
  }

  await prisma.$transaction(async (tx) => {
    await tx.pipelineStage.update({
      where: { id: existing.id },
      data: { deletedAt: new Date(), isDefault: false },
    });

    if (existing.isDefault) {
      const replacement = await tx.pipelineStage.findFirst({
        where: { workspaceId, deletedAt: null },
        orderBy: [{ position: 'asc' }],
        select: { id: true },
      });
      if (replacement) {
        await tx.pipelineStage.update({
          where: { id: replacement.id },
          data: { isDefault: true },
        });
      }
    }
  });
}

export async function listCustomFields(workspaceId: string): Promise<CustomFieldDto[]> {
  const rows = await prisma.customField.findMany({
    where: { workspaceId, deletedAt: null },
    orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
  });

  return rows.map(toCustomFieldDto);
}

export async function createCustomField(
  workspaceId: string,
  input: CreateCustomFieldInput,
): Promise<CustomFieldDto> {
  const key = input.key ?? toFieldKey(input.name);
  const duplicate = await prisma.customField.findFirst({
    where: { workspaceId, key, deletedAt: null },
    select: { id: true },
  });
  if (duplicate) {
    throw new ConflictError(`Custom field key "${key}" already exists`);
  }

  const last = await prisma.customField.findFirst({
    where: { workspaceId, deletedAt: null },
    orderBy: [{ position: 'desc' }],
    select: { position: true },
  });

  const fieldType = input.fieldType ?? CUSTOM_FIELD_TYPES.TEXT;
  const created = await prisma.customField.create({
    data: {
      workspaceId,
      name: input.name,
      key,
      fieldType,
      options: fieldType === CUSTOM_FIELD_TYPES.SELECT ? (input.options ?? []) : [],
      isRequired: input.isRequired ?? false,
      position: (last?.position ?? -1) + 1,
    },
  });

  return toCustomFieldDto(created);
}

export async function updateCustomField(
  workspaceId: string,
  fieldId: string,
  input: UpdateCustomFieldInput,
): Promise<CustomFieldDto> {
  const existing = await prisma.customField.findFirst({
    where: { id: fieldId, workspaceId, deletedAt: null },
  });
  if (!existing) {
    throw new NotFoundError('Custom field');
  }

  const updated = await prisma.customField.update({
    where: { id: existing.id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.fieldType !== undefined ? { fieldType: input.fieldType } : {}),
      ...(input.options !== undefined ? { options: input.options } : {}),
      ...(input.isRequired !== undefined ? { isRequired: input.isRequired } : {}),
      ...(input.position !== undefined ? { position: input.position } : {}),
    },
  });

  return toCustomFieldDto(updated);
}

export async function deleteCustomField(workspaceId: string, fieldId: string): Promise<void> {
  const existing = await prisma.customField.findFirst({
    where: { id: fieldId, workspaceId, deletedAt: null },
    select: { id: true },
  });
  if (!existing) {
    throw new NotFoundError('Custom field');
  }

  await prisma.customField.update({
    where: { id: existing.id },
    data: { deletedAt: new Date() },
  });
}
