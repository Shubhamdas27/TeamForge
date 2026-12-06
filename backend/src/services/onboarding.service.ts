import {
  ONBOARDING_STATUSES,
  PERMISSIONS,
  type AssignOnboardingInput,
  type ChecklistItemDto,
  type CreateOnboardingTemplateInput,
  type OnboardingChecklistDto,
  type OnboardingStatus,
  type Permission,
  type UpdateOnboardingTemplateInput,
} from '../shared/index.js';
import { prisma } from '../lib/prisma.js';
import { ForbiddenError, NotFoundError } from '../utils/errors.js';
import { notifyOnboardingAssigned } from './email.service.js';
import { hrPersonInclude, resolveVisibleHrMemberIds, toHrPersonDto } from './hr-scope.js';

export function computeChecklistProgress(items: ReadonlyArray<{ isCompleted: boolean }>): {
  completedCount: number;
  totalCount: number;
  completionPercentage: number;
  status: OnboardingStatus;
} {
  const totalCount = items.length;
  const completedCount = items.filter((item) => item.isCompleted).length;
  const completionPercentage =
    totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

  let status: OnboardingStatus = ONBOARDING_STATUSES.NOT_STARTED;
  if (totalCount > 0 && completedCount === totalCount) {
    status = ONBOARDING_STATUSES.COMPLETED;
  } else if (completedCount > 0) {
    status = ONBOARDING_STATUSES.IN_PROGRESS;
  }

  return { completedCount, totalCount, completionPercentage, status };
}

function toChecklistItemDto(row: {
  id: string;
  workspaceId: string;
  checklistId: string;
  title: string;
  description: string | null;
  category: string | null;
  sortOrder: number;
  dueDaysOffset: number;
  isCompleted: boolean;
  completedAt: Date | null;
  completedById: string | null;
  createdAt: Date;
  updatedAt: Date;
}): ChecklistItemDto {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    checklistId: row.checklistId,
    title: row.title,
    description: row.description,
    category: row.category,
    sortOrder: row.sortOrder,
    dueDaysOffset: row.dueDaysOffset,
    isCompleted: row.isCompleted,
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
    completedById: row.completedById,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

const checklistInclude = {
  member: { include: hrPersonInclude },
  items: {
    orderBy: [{ sortOrder: 'asc' as const }, { createdAt: 'asc' as const }],
  },
};

function toChecklistDto(row: {
  id: string;
  workspaceId: string;
  title: string;
  description: string | null;
  isTemplate: boolean;
  memberId: string | null;
  status: string;
  assignedById: string | null;
  startDate: string | null;
  createdAt: Date;
  updatedAt: Date;
  member: {
    id: string;
    user: {
      id: string;
      firstName: string | null;
      lastName: string | null;
      email: string;
      avatarUrl: string | null;
    };
  } | null;
  items: Array<{
    id: string;
    workspaceId: string;
    checklistId: string;
    title: string;
    description: string | null;
    category: string | null;
    sortOrder: number;
    dueDaysOffset: number;
    isCompleted: boolean;
    completedAt: Date | null;
    completedById: string | null;
    createdAt: Date;
    updatedAt: Date;
  }>;
}): OnboardingChecklistDto {
  const progress = computeChecklistProgress(row.items);
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    title: row.title,
    description: row.description,
    isTemplate: row.isTemplate,
    memberId: row.memberId,
    member: row.member ? toHrPersonDto(row.member) : null,
    status: row.isTemplate ? ONBOARDING_STATUSES.NOT_STARTED : progress.status,
    assignedById: row.assignedById,
    startDate: row.startDate,
    completedCount: progress.completedCount,
    totalCount: progress.totalCount,
    completionPercentage: progress.completionPercentage,
    items: row.items.map(toChecklistItemDto),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listOnboardingTemplates(
  workspaceId: string,
): Promise<OnboardingChecklistDto[]> {
  const rows = await prisma.onboardingChecklist.findMany({
    where: { workspaceId, isTemplate: true, deletedAt: null },
    include: checklistInclude,
    orderBy: [{ title: 'asc' }],
  });

  return rows.map(toChecklistDto);
}

export async function createOnboardingTemplate(
  workspaceId: string,
  creatorMemberId: string,
  input: CreateOnboardingTemplateInput,
): Promise<OnboardingChecklistDto> {
  const created = await prisma.onboardingChecklist.create({
    data: {
      workspaceId,
      title: input.title,
      description: input.description ?? null,
      isTemplate: true,
      assignedById: creatorMemberId,
      items: {
        create: input.items.map((item, idx) => ({
          workspaceId,
          title: item.title,
          description: item.description ?? null,
          category: item.category ?? null,
          sortOrder: idx,
          dueDaysOffset: item.dueDaysOffset ?? 0,
        })),
      },
    },
    include: checklistInclude,
  });

  return toChecklistDto(created);
}

export async function updateOnboardingTemplate(
  workspaceId: string,
  templateId: string,
  input: UpdateOnboardingTemplateInput,
): Promise<OnboardingChecklistDto> {
  const existing = await prisma.onboardingChecklist.findFirst({
    where: { id: templateId, workspaceId, isTemplate: true, deletedAt: null },
    select: { id: true },
  });
  if (!existing) {
    throw new NotFoundError('Onboarding template');
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (input.items) {
      await tx.checklistItem.deleteMany({
        where: { workspaceId, checklistId: existing.id },
      });
    }

    return tx.onboardingChecklist.update({
      where: { id: existing.id },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.items
          ? {
              items: {
                create: input.items.map((item, idx) => ({
                  workspaceId,
                  title: item.title,
                  description: item.description ?? null,
                  category: item.category ?? null,
                  sortOrder: idx,
                  dueDaysOffset: item.dueDaysOffset ?? 0,
                })),
              },
            }
          : {}),
      },
      include: checklistInclude,
    });
  });

  return toChecklistDto(updated);
}

export async function deleteOnboardingTemplate(
  workspaceId: string,
  templateId: string,
): Promise<void> {
  const existing = await prisma.onboardingChecklist.findFirst({
    where: { id: templateId, workspaceId, isTemplate: true, deletedAt: null },
    select: { id: true },
  });
  if (!existing) {
    throw new NotFoundError('Onboarding template');
  }

  await prisma.onboardingChecklist.update({
    where: { id: existing.id },
    data: { deletedAt: new Date() },
  });
}

export async function assignOnboardingChecklist(
  workspaceId: string,
  assignerMemberId: string,
  input: AssignOnboardingInput,
): Promise<OnboardingChecklistDto> {
  const [template, member] = await Promise.all([
    prisma.onboardingChecklist.findFirst({
      where: { id: input.templateId, workspaceId, isTemplate: true, deletedAt: null },
      include: { items: { orderBy: { sortOrder: 'asc' } } },
    }),
    prisma.member.findFirst({
      where: { id: input.memberId, workspaceId, deletedAt: null },
      include: hrPersonInclude,
    }),
  ]);

  if (!template) {
    throw new NotFoundError('Onboarding template');
  }
  if (!member) {
    throw new NotFoundError('Workspace member');
  }

  const startDate = input.startDate ?? new Date().toISOString().slice(0, 10);
  const created = await prisma.onboardingChecklist.create({
    data: {
      workspaceId,
      title: template.title,
      description: template.description,
      isTemplate: false,
      memberId: member.id,
      status: ONBOARDING_STATUSES.NOT_STARTED,
      assignedById: assignerMemberId,
      startDate,
      items: {
        create: template.items.map((item, idx) => ({
          workspaceId,
          title: item.title,
          description: item.description,
          category: item.category,
          sortOrder: idx,
          dueDaysOffset: item.dueDaysOffset,
        })),
      },
    },
    include: checklistInclude,
  });

  const dto = toChecklistDto(created);
  await notifyOnboardingAssigned({
    checklistTitle: dto.title,
    memberName: dto.member?.name ?? member.user.email,
    recipientEmail: member.user.email,
    itemCount: dto.totalCount,
    startDate,
  });

  return dto;
}

export async function listOnboardingChecklists(
  workspaceId: string,
  actorMemberId: string,
  permissions: readonly Permission[],
  scope?: 'self' | 'team' | 'all',
): Promise<OnboardingChecklistDto[]> {
  const visibleIds = await resolveVisibleHrMemberIds(
    workspaceId,
    actorMemberId,
    permissions,
    scope,
  );

  const rows = await prisma.onboardingChecklist.findMany({
    where: {
      workspaceId,
      isTemplate: false,
      deletedAt: null,
      ...(visibleIds ? { memberId: { in: visibleIds } } : {}),
    },
    include: checklistInclude,
    orderBy: [{ createdAt: 'desc' }],
  });

  return rows.map(toChecklistDto);
}

export async function toggleChecklistItem(
  workspaceId: string,
  itemId: string,
  actorMemberId: string,
  permissions: readonly Permission[],
  isCompleted: boolean,
): Promise<OnboardingChecklistDto> {
  const hasHrManage = permissions.includes(PERMISSIONS.HR_MANAGE);

  const item = await prisma.checklistItem.findFirst({
    where: { id: itemId, workspaceId },
    include: {
      checklist: {
        select: {
          id: true,
          isTemplate: true,
          memberId: true,
          deletedAt: true,
        },
      },
    },
  });

  if (!item || item.checklist.deletedAt || item.checklist.isTemplate) {
    throw new NotFoundError('Onboarding checklist item');
  }

  if (item.checklist.memberId !== actorMemberId && !hasHrManage) {
    throw new ForbiddenError('Only the assigned member or HR admins can update checklist items');
  }

  const updatedChecklist = await prisma.$transaction(async (tx) => {
    await tx.checklistItem.update({
      where: { id: item.id },
      data: {
        isCompleted,
        completedAt: isCompleted ? new Date() : null,
        completedById: isCompleted ? actorMemberId : null,
      },
    });

    const allItems = await tx.checklistItem.findMany({
      where: { workspaceId, checklistId: item.checklist.id },
      select: { isCompleted: true },
    });

    const progress = computeChecklistProgress(allItems);
    return tx.onboardingChecklist.update({
      where: { id: item.checklist.id },
      data: { status: progress.status },
      include: checklistInclude,
    });
  });

  return toChecklistDto(updatedChecklist);
}
