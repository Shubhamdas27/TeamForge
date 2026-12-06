import {
  DEFAULT_KB_TEMPLATES,
  type CreateKbTemplateInput,
  type KbTemplateDto,
  type UpdateKbTemplateInput,
} from '../shared/index.js';
import { prisma } from '../lib/prisma.js';
import { NotFoundError } from '../utils/errors.js';
import { markdownToSanitizedHtml, sanitizeKbHtml } from './kb-sanitizer.service.js';

function toKbTemplateDto(row: {
  id: string;
  workspaceId: string;
  name: string;
  description: string | null;
  category: string;
  contentHtml: string;
  contentMarkdown: string;
  isSystem: boolean;
  createdById: string | null;
  createdAt: Date;
  updatedAt: Date;
}): KbTemplateDto {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    name: row.name,
    description: row.description,
    category: row.category,
    contentHtml: row.contentHtml,
    contentMarkdown: row.contentMarkdown,
    isSystem: row.isSystem,
    createdById: row.createdById,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function ensureDefaultKbTemplates(workspaceId: string): Promise<void> {
  const count = await prisma.template.count({
    where: { workspaceId, deletedAt: null },
  });
  if (count > 0) {
    return;
  }

  await prisma.template.createMany({
    data: DEFAULT_KB_TEMPLATES.map((tpl) => ({
      workspaceId,
      name: tpl.name,
      description: tpl.description,
      category: tpl.category,
      contentHtml: sanitizeKbHtml(tpl.contentHtml),
      contentMarkdown: tpl.contentMarkdown,
      isSystem: true,
    })),
  });
}

export async function listKbTemplates(workspaceId: string): Promise<KbTemplateDto[]> {
  await ensureDefaultKbTemplates(workspaceId);
  const rows = await prisma.template.findMany({
    where: { workspaceId, deletedAt: null },
    orderBy: [{ isSystem: 'desc' }, { name: 'asc' }],
  });
  return rows.map(toKbTemplateDto);
}

export async function createKbTemplate(
  workspaceId: string,
  creatorMemberId: string,
  input: CreateKbTemplateInput,
): Promise<KbTemplateDto> {
  await ensureDefaultKbTemplates(workspaceId);
  const sanitizedHtml =
    sanitizeKbHtml(input.contentHtml) || markdownToSanitizedHtml(input.contentMarkdown ?? '');

  const created = await prisma.template.create({
    data: {
      workspaceId,
      name: input.name,
      description: input.description ?? null,
      category: input.category ?? 'General',
      contentHtml: sanitizedHtml,
      contentMarkdown: input.contentMarkdown ?? '',
      isSystem: false,
      createdById: creatorMemberId,
    },
  });

  return toKbTemplateDto(created);
}

export async function updateKbTemplate(
  workspaceId: string,
  templateId: string,
  input: UpdateKbTemplateInput,
): Promise<KbTemplateDto> {
  const existing = await prisma.template.findFirst({
    where: { id: templateId, workspaceId, deletedAt: null },
  });
  if (!existing) {
    throw new NotFoundError('Knowledge base template');
  }

  const nextHtml = input.contentHtml !== undefined ? sanitizeKbHtml(input.contentHtml) : undefined;

  const updated = await prisma.template.update({
    where: { id: existing.id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.category !== undefined ? { category: input.category } : {}),
      ...(nextHtml !== undefined ? { contentHtml: nextHtml } : {}),
      ...(input.contentMarkdown !== undefined ? { contentMarkdown: input.contentMarkdown } : {}),
    },
  });

  return toKbTemplateDto(updated);
}

export async function deleteKbTemplate(workspaceId: string, templateId: string): Promise<void> {
  const existing = await prisma.template.findFirst({
    where: { id: templateId, workspaceId, deletedAt: null },
    select: { id: true },
  });
  if (!existing) {
    throw new NotFoundError('Knowledge base template');
  }

  await prisma.template.update({
    where: { id: existing.id },
    data: { deletedAt: new Date() },
  });
}
