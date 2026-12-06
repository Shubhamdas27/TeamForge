import {
  NOTIFICATION_TYPES,
  PAGE_STATUSES,
  PERMISSIONS,
  type AnnouncementDto,
  type CreatePageCommentInput,
  type CreatePageInput,
  type ListPagesQuery,
  type PageCommentDto,
  type PageDetailDto,
  type PageSearchResultDto,
  type PageStatus,
  type PageSummaryDto,
  type PageTreeNodeDto,
  type PageVersionDiffDto,
  type PageVersionDto,
  type Permission,
  type SearchPagesQuery,
  type ToggleAnnouncementInput,
  type TransitionPageStatusInput,
  type UpdatePageInput,
} from '../shared/index.js';
import { prisma } from '../lib/prisma.js';
import { BadRequestError, ForbiddenError, NotFoundError } from '../utils/errors.js';
import { hrPersonInclude, toHrPersonDto } from './hr-scope.js';
import {
  buildSearchSnippet,
  computeVersionLineDiff,
  htmlToPlainText,
  markdownToSanitizedHtml,
  sanitizeKbHtml,
} from './kb-sanitizer.service.js';
import { dispatchMemberNotificationsSafe } from './notifications.service.js';

const pageSummaryInclude = {
  team: { select: { id: true, name: true } },
  author: { include: hrPersonInclude },
  updatedBy: { include: hrPersonInclude },
  reviewer: { include: hrPersonInclude },
} as const;

interface PersonRowShape {
  id: string;
  user: {
    id: string;
    firstName: string | null;
    lastName: string | null;
    email: string;
    avatarUrl: string | null;
  };
}

interface PageRowShape {
  id: string;
  workspaceId: string;
  parentId: string | null;
  teamId: string | null;
  title: string;
  slug: string;
  icon: string | null;
  contentHtml: string;
  contentMarkdown: string;
  status: string;
  versionCount: number;
  isPinnedAnnouncement: boolean;
  announcementExpiresAt: Date | null;
  authorId: string | null;
  updatedById: string | null;
  reviewerId: string | null;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  team: { id: string; name: string } | null;
  author: PersonRowShape | null;
  updatedBy: PersonRowShape | null;
  reviewer: PersonRowShape | null;
}

function toSlug(title: string): string {
  const base = title
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 140);
  return base || 'page';
}

function toPageSummaryDto(row: PageRowShape): PageSummaryDto {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    title: row.title,
    slug: row.slug,
    icon: row.icon,
    parentId: row.parentId,
    teamId: row.teamId,
    teamName: row.team?.name ?? null,
    status: row.status as PageStatus,
    isPinnedAnnouncement: row.isPinnedAnnouncement,
    announcementExpiresAt: row.announcementExpiresAt
      ? row.announcementExpiresAt.toISOString()
      : null,
    versionCount: row.versionCount,
    authorId: row.authorId,
    author: row.author ? toHrPersonDto(row.author) : null,
    updatedById: row.updatedById,
    updatedBy: row.updatedBy ? toHrPersonDto(row.updatedBy) : null,
    reviewerId: row.reviewerId,
    reviewer: row.reviewer ? toHrPersonDto(row.reviewer) : null,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function toPageVersionDto(row: {
  id: string;
  workspaceId: string;
  pageId: string;
  versionNumber: number;
  title: string;
  contentHtml: string;
  contentMarkdown: string;
  changeSummary: string | null;
  createdById: string | null;
  createdBy: PersonRowShape | null;
  createdAt: Date;
}): PageVersionDto {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    pageId: row.pageId,
    versionNumber: row.versionNumber,
    title: row.title,
    contentHtml: row.contentHtml,
    contentMarkdown: row.contentMarkdown,
    changeSummary: row.changeSummary,
    createdById: row.createdById,
    createdBy: row.createdBy ? toHrPersonDto(row.createdBy) : null,
    createdAt: row.createdAt.toISOString(),
  };
}

function toPageCommentDto(row: {
  id: string;
  workspaceId: string;
  pageId: string;
  authorId: string;
  author: PersonRowShape;
  parentCommentId: string | null;
  content: string;
  createdAt: Date;
  updatedAt: Date;
}): PageCommentDto {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    pageId: row.pageId,
    authorId: row.authorId,
    author: toHrPersonDto(row.author),
    parentCommentId: row.parentCommentId,
    content: row.content,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

async function getMemberTeamIdSet(workspaceId: string, memberId: string): Promise<Set<string>> {
  const rows = await prisma.teamMember.findMany({
    where: { workspaceId, memberId, team: { deletedAt: null } },
    select: { teamId: true },
  });
  return new Set(rows.map((r) => r.teamId));
}

function canMemberAccessPage(
  page: { teamId: string | null; status: string },
  memberTeamIds: ReadonlySet<string>,
  permissions: readonly Permission[],
): boolean {
  const canPublish = permissions.includes(PERMISSIONS.KB_PUBLISH);
  const canWrite = canPublish || permissions.includes(PERMISSIONS.KB_WRITE);

  if (page.teamId && !canPublish && !memberTeamIds.has(page.teamId)) {
    return false;
  }
  if (page.status !== PAGE_STATUSES.PUBLISHED && !canWrite) {
    return false;
  }
  return true;
}

export function buildPageTree(pages: readonly PageSummaryDto[]): PageTreeNodeDto[] {
  const nodeMap = new Map<string, PageTreeNodeDto>();
  for (const page of pages) {
    nodeMap.set(page.id, { ...page, children: [] });
  }

  const roots: PageTreeNodeDto[] = [];
  for (const page of pages) {
    const node = nodeMap.get(page.id);
    if (!node) {
      continue;
    }
    const parent = page.parentId ? nodeMap.get(page.parentId) : undefined;
    if (parent) {
      parent.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}

async function resolveUniqueSlug(
  workspaceId: string,
  title: string,
  excludePageId?: string,
): Promise<string> {
  const base = toSlug(title);
  let candidate = base;

  for (let counter = 2; counter <= 100; counter += 1) {
    const collision = await prisma.page.findFirst({
      where: {
        workspaceId,
        slug: candidate,
        deletedAt: null,
        ...(excludePageId ? { id: { not: excludePageId } } : {}),
      },
      select: { id: true },
    });
    if (!collision) {
      return candidate;
    }
    candidate = `${base}-${counter}`;
  }

  return `${base}-${Date.now()}`;
}

async function assertNoParentCycle(
  workspaceId: string,
  pageId: string,
  nextParentId: string | null,
): Promise<void> {
  if (!nextParentId) {
    return;
  }
  if (nextParentId === pageId) {
    throw new BadRequestError('A page cannot be its own parent');
  }

  const workspacePages = await prisma.page.findMany({
    where: { workspaceId, deletedAt: null },
    select: { id: true, parentId: true },
  });

  const parentById = new Map(workspacePages.map((p) => [p.id, p.parentId]));
  if (!parentById.has(nextParentId)) {
    throw new NotFoundError('Parent page');
  }

  let cursor: string | null = nextParentId;
  const visited = new Set<string>();
  while (cursor) {
    if (cursor === pageId) {
      throw new BadRequestError('Cannot move a page under one of its descendants');
    }
    if (visited.has(cursor)) {
      break;
    }
    visited.add(cursor);
    cursor = parentById.get(cursor) ?? null;
  }
}

async function validateTeamScope(
  workspaceId: string,
  memberId: string,
  permissions: readonly Permission[],
  teamId: string | null | undefined,
): Promise<void> {
  if (!teamId) {
    return;
  }
  const team = await prisma.team.findFirst({
    where: { id: teamId, workspaceId, deletedAt: null },
    select: { id: true },
  });
  if (!team) {
    throw new NotFoundError('Team');
  }
  if (!permissions.includes(PERMISSIONS.KB_PUBLISH)) {
    const memberTeams = await getMemberTeamIdSet(workspaceId, memberId);
    if (!memberTeams.has(teamId)) {
      throw new ForbiddenError('You can only assign KB pages to teams you belong to');
    }
  }
}

function resolveInitialContent(
  inputHtml: string | undefined,
  inputMarkdown: string | undefined,
  template?: { contentHtml: string; contentMarkdown: string } | null,
): { contentHtml: string; contentMarkdown: string } {
  if (inputHtml !== undefined && inputHtml.trim().length > 0) {
    return {
      contentHtml: sanitizeKbHtml(inputHtml),
      contentMarkdown: inputMarkdown ?? '',
    };
  }
  if (inputMarkdown !== undefined && inputMarkdown.trim().length > 0) {
    return {
      contentHtml: markdownToSanitizedHtml(inputMarkdown),
      contentMarkdown: inputMarkdown,
    };
  }
  if (template) {
    return {
      contentHtml: sanitizeKbHtml(template.contentHtml),
      contentMarkdown: template.contentMarkdown,
    };
  }
  return {
    contentHtml: '<p></p>',
    contentMarkdown: '',
  };
}

export async function listPagesTree(
  workspaceId: string,
  memberId: string,
  permissions: readonly Permission[],
  query: ListPagesQuery,
): Promise<PageTreeNodeDto[]> {
  const memberTeamIds = await getMemberTeamIdSet(workspaceId, memberId);
  const canWrite =
    permissions.includes(PERMISSIONS.KB_WRITE) || permissions.includes(PERMISSIONS.KB_PUBLISH);

  const rows = await prisma.page.findMany({
    where: {
      workspaceId,
      deletedAt: null,
      ...(query.teamId ? { teamId: query.teamId } : {}),
      ...(query.status
        ? { status: query.status }
        : !canWrite || !query.includeDrafts
          ? { status: PAGE_STATUSES.PUBLISHED }
          : {}),
    },
    include: pageSummaryInclude,
    orderBy: [{ title: 'asc' }],
  });

  const visible = rows
    .filter((row) => canMemberAccessPage(row, memberTeamIds, permissions))
    .map(toPageSummaryDto);

  return buildPageTree(visible);
}

export async function listActiveAnnouncements(
  workspaceId: string,
  memberId: string,
  permissions: readonly Permission[],
): Promise<AnnouncementDto[]> {
  const memberTeamIds = await getMemberTeamIdSet(workspaceId, memberId);
  const now = new Date();

  const rows = await prisma.page.findMany({
    where: {
      workspaceId,
      deletedAt: null,
      status: PAGE_STATUSES.PUBLISHED,
      isPinnedAnnouncement: true,
      OR: [{ announcementExpiresAt: null }, { announcementExpiresAt: { gt: now } }],
    },
    include: pageSummaryInclude,
    orderBy: [{ publishedAt: 'desc' }, { updatedAt: 'desc' }],
    take: 10,
  });

  return rows
    .filter((row) => canMemberAccessPage(row, memberTeamIds, permissions))
    .map((row) => {
      const plain = htmlToPlainText(row.contentHtml).replace(/\s+/g, ' ').trim();
      const excerpt = plain.length > 180 ? `${plain.slice(0, 177)}...` : plain;
      return {
        id: row.id,
        title: row.title,
        slug: row.slug,
        icon: row.icon,
        teamId: row.teamId,
        teamName: row.team?.name ?? null,
        excerpt: excerpt || row.title,
        announcementExpiresAt: row.announcementExpiresAt
          ? row.announcementExpiresAt.toISOString()
          : null,
        publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
        updatedAt: row.updatedAt.toISOString(),
        author: row.author ? toHrPersonDto(row.author) : null,
      };
    });
}

export async function searchPages(
  workspaceId: string,
  memberId: string,
  permissions: readonly Permission[],
  query: SearchPagesQuery,
): Promise<PageSearchResultDto[]> {
  const memberTeamIds = await getMemberTeamIdSet(workspaceId, memberId);
  const canWrite =
    permissions.includes(PERMISSIONS.KB_WRITE) || permissions.includes(PERMISSIONS.KB_PUBLISH);

  const rows = await prisma.page.findMany({
    where: {
      workspaceId,
      deletedAt: null,
      ...(query.teamId ? { teamId: query.teamId } : {}),
      ...(query.status
        ? { status: query.status }
        : canWrite
          ? {}
          : { status: PAGE_STATUSES.PUBLISHED }),
      OR: [
        { title: { contains: query.q, mode: 'insensitive' } },
        { contentMarkdown: { contains: query.q, mode: 'insensitive' } },
        { contentHtml: { contains: query.q, mode: 'insensitive' } },
      ],
    },
    include: { team: { select: { name: true } } },
    orderBy: [{ updatedAt: 'desc' }],
    take: query.limit * 2,
  });

  return rows
    .filter((row) => canMemberAccessPage(row, memberTeamIds, permissions))
    .slice(0, query.limit)
    .map((row) => ({
      id: row.id,
      title: row.title,
      slug: row.slug,
      teamId: row.teamId,
      teamName: row.team?.name ?? null,
      status: row.status as PageStatus,
      snippet: buildSearchSnippet(row.title, row.contentMarkdown, row.contentHtml, query.q),
      updatedAt: row.updatedAt.toISOString(),
    }));
}

export async function getPageDetail(
  workspaceId: string,
  memberId: string,
  permissions: readonly Permission[],
  pageId: string,
): Promise<PageDetailDto> {
  const memberTeamIds = await getMemberTeamIdSet(workspaceId, memberId);
  const row = await prisma.page.findFirst({
    where: { id: pageId, workspaceId, deletedAt: null },
    include: {
      ...pageSummaryInclude,
      versions: {
        where: { workspaceId },
        include: { createdBy: { include: hrPersonInclude } },
        orderBy: [{ versionNumber: 'desc' }],
        take: 30,
      },
      comments: {
        where: { workspaceId, deletedAt: null },
        include: { author: { include: hrPersonInclude } },
        orderBy: [{ createdAt: 'asc' }],
      },
    },
  });

  if (!row) {
    throw new NotFoundError('Knowledge base page');
  }
  if (!canMemberAccessPage(row, memberTeamIds, permissions)) {
    throw new ForbiddenError('You do not have permission to view this page');
  }

  return {
    ...toPageSummaryDto(row),
    contentHtml: row.contentHtml,
    contentMarkdown: row.contentMarkdown,
    versions: row.versions.map(toPageVersionDto),
    comments: row.comments.map(toPageCommentDto),
  };
}

export async function createPage(
  workspaceId: string,
  memberId: string,
  permissions: readonly Permission[],
  input: CreatePageInput,
): Promise<PageDetailDto> {
  await validateTeamScope(workspaceId, memberId, permissions, input.teamId);

  if (input.parentId) {
    const parent = await prisma.page.findFirst({
      where: { id: input.parentId, workspaceId, deletedAt: null },
      select: { id: true },
    });
    if (!parent) {
      throw new NotFoundError('Parent page');
    }
  }

  const template = input.templateId
    ? await prisma.template.findFirst({
        where: { id: input.templateId, workspaceId, deletedAt: null },
        select: { contentHtml: true, contentMarkdown: true },
      })
    : null;
  if (input.templateId && !template) {
    throw new NotFoundError('Knowledge base template');
  }

  const { contentHtml, contentMarkdown } = resolveInitialContent(
    input.contentHtml,
    input.contentMarkdown,
    template,
  );
  const slug = await resolveUniqueSlug(workspaceId, input.title);

  const created = await prisma.$transaction(async (tx) => {
    const page = await tx.page.create({
      data: {
        workspaceId,
        title: input.title,
        slug,
        icon: input.icon ?? null,
        parentId: input.parentId ?? null,
        teamId: input.teamId ?? null,
        contentHtml,
        contentMarkdown,
        status: PAGE_STATUSES.DRAFT,
        versionCount: 1,
        authorId: memberId,
        updatedById: memberId,
      },
      include: pageSummaryInclude,
    });

    await tx.pageVersion.create({
      data: {
        workspaceId,
        pageId: page.id,
        versionNumber: 1,
        title: page.title,
        contentHtml,
        contentMarkdown,
        changeSummary: input.changeSummary ?? 'Initial draft created',
        createdById: memberId,
      },
    });

    return page;
  });

  return getPageDetail(workspaceId, memberId, permissions, created.id);
}

export async function updatePage(
  workspaceId: string,
  memberId: string,
  permissions: readonly Permission[],
  pageId: string,
  input: UpdatePageInput,
): Promise<PageDetailDto> {
  const existing = await prisma.page.findFirst({
    where: { id: pageId, workspaceId, deletedAt: null },
  });
  if (!existing) {
    throw new NotFoundError('Knowledge base page');
  }

  const memberTeamIds = await getMemberTeamIdSet(workspaceId, memberId);
  if (!canMemberAccessPage(existing, memberTeamIds, permissions)) {
    throw new ForbiddenError('You do not have access to edit this page');
  }

  if (input.teamId !== undefined) {
    await validateTeamScope(workspaceId, memberId, permissions, input.teamId);
  }
  if (input.parentId !== undefined) {
    await assertNoParentCycle(workspaceId, existing.id, input.parentId);
  }

  const nextTitle = input.title ?? existing.title;
  const nextSlug =
    input.title !== undefined && input.title !== existing.title
      ? await resolveUniqueSlug(workspaceId, input.title, existing.id)
      : existing.slug;

  let nextHtml = existing.contentHtml;
  if (input.contentHtml !== undefined) {
    nextHtml = sanitizeKbHtml(input.contentHtml);
  } else if (input.contentMarkdown !== undefined) {
    nextHtml = markdownToSanitizedHtml(input.contentMarkdown);
  }
  const nextMarkdown =
    input.contentMarkdown !== undefined ? input.contentMarkdown : existing.contentMarkdown;

  const contentChanged =
    nextTitle !== existing.title ||
    nextHtml !== existing.contentHtml ||
    nextMarkdown !== existing.contentMarkdown;
  const nextVersionNumber = contentChanged ? existing.versionCount + 1 : existing.versionCount;

  await prisma.$transaction(async (tx) => {
    await tx.page.update({
      where: { id: existing.id },
      data: {
        title: nextTitle,
        slug: nextSlug,
        ...(input.icon !== undefined ? { icon: input.icon } : {}),
        ...(input.parentId !== undefined ? { parentId: input.parentId } : {}),
        ...(input.teamId !== undefined ? { teamId: input.teamId } : {}),
        contentHtml: nextHtml,
        contentMarkdown: nextMarkdown,
        versionCount: nextVersionNumber,
        updatedById: memberId,
      },
    });

    if (contentChanged) {
      await tx.pageVersion.create({
        data: {
          workspaceId,
          pageId: existing.id,
          versionNumber: nextVersionNumber,
          title: nextTitle,
          contentHtml: nextHtml,
          contentMarkdown: nextMarkdown,
          changeSummary: input.changeSummary ?? `Updated to v${nextVersionNumber}`,
          createdById: memberId,
        },
      });
    }
  });

  return getPageDetail(workspaceId, memberId, permissions, existing.id);
}

export async function transitionPageStatus(
  workspaceId: string,
  memberId: string,
  permissions: readonly Permission[],
  pageId: string,
  input: TransitionPageStatusInput,
): Promise<PageDetailDto> {
  const existing = await prisma.page.findFirst({
    where: { id: pageId, workspaceId, deletedAt: null },
  });
  if (!existing) {
    throw new NotFoundError('Knowledge base page');
  }

  const canPublish = permissions.includes(PERMISSIONS.KB_PUBLISH);
  if (input.status === PAGE_STATUSES.PUBLISHED && !canPublish) {
    throw new ForbiddenError('Only publishers can approve and publish pages');
  }

  const isPublishing = input.status === PAGE_STATUSES.PUBLISHED;
  const unpublishing = input.status !== PAGE_STATUSES.PUBLISHED && existing.isPinnedAnnouncement;

  await prisma.page.update({
    where: { id: existing.id },
    data: {
      status: input.status,
      updatedById: memberId,
      ...(isPublishing ? { publishedAt: new Date(), reviewerId: memberId } : {}),
      ...(unpublishing ? { isPinnedAnnouncement: false, announcementExpiresAt: null } : {}),
    },
  });

  if (isPublishing && existing.authorId && existing.authorId !== memberId) {
    await dispatchMemberNotificationsSafe(workspaceId, [existing.authorId], {
      type: NOTIFICATION_TYPES.KB_PUBLISHED,
      title: `Wiki page published: ${existing.title}`,
      body: `Your knowledge base page "${existing.title}" has been approved and published.`,
      href: `/kb/${existing.id}`,
    });
  }

  return getPageDetail(workspaceId, memberId, permissions, existing.id);
}

export async function togglePageAnnouncement(
  workspaceId: string,
  memberId: string,
  permissions: readonly Permission[],
  pageId: string,
  input: ToggleAnnouncementInput,
): Promise<PageDetailDto> {
  const existing = await prisma.page.findFirst({
    where: { id: pageId, workspaceId, deletedAt: null },
  });
  if (!existing) {
    throw new NotFoundError('Knowledge base page');
  }
  if (input.isPinnedAnnouncement && existing.status !== PAGE_STATUSES.PUBLISHED) {
    throw new BadRequestError('Publish the page before pinning it as an announcement banner');
  }

  await prisma.page.update({
    where: { id: existing.id },
    data: {
      isPinnedAnnouncement: input.isPinnedAnnouncement,
      announcementExpiresAt: input.isPinnedAnnouncement
        ? input.announcementExpiresAt
          ? new Date(input.announcementExpiresAt)
          : null
        : null,
      updatedById: memberId,
    },
  });

  return getPageDetail(workspaceId, memberId, permissions, existing.id);
}

export async function deletePage(
  workspaceId: string,
  memberId: string,
  permissions: readonly Permission[],
  pageId: string,
): Promise<void> {
  const existing = await prisma.page.findFirst({
    where: { id: pageId, workspaceId, deletedAt: null },
    select: { id: true, parentId: true, authorId: true },
  });
  if (!existing) {
    throw new NotFoundError('Knowledge base page');
  }

  const canPublish = permissions.includes(PERMISSIONS.KB_PUBLISH);
  if (!canPublish && existing.authorId !== memberId) {
    throw new ForbiddenError('Only the author or a KB publisher can delete this page');
  }

  await prisma.$transaction(async (tx) => {
    await tx.page.updateMany({
      where: { workspaceId, parentId: existing.id, deletedAt: null },
      data: { parentId: existing.parentId },
    });
    await tx.page.update({
      where: { id: existing.id },
      data: { deletedAt: new Date(), isPinnedAnnouncement: false },
    });
  });
}

export async function diffPageVersions(
  workspaceId: string,
  memberId: string,
  permissions: readonly Permission[],
  pageId: string,
  versionId: string,
  compareToVersionId?: string,
): Promise<PageVersionDiffDto> {
  const page = await prisma.page.findFirst({
    where: { id: pageId, workspaceId, deletedAt: null },
    select: { id: true, teamId: true, status: true },
  });
  if (!page) {
    throw new NotFoundError('Knowledge base page');
  }
  const memberTeamIds = await getMemberTeamIdSet(workspaceId, memberId);
  if (!canMemberAccessPage(page, memberTeamIds, permissions)) {
    throw new ForbiddenError('You do not have access to this page');
  }

  const toVersion = await prisma.pageVersion.findFirst({
    where: { id: versionId, workspaceId, pageId },
  });
  if (!toVersion) {
    throw new NotFoundError('Page version');
  }

  const fromVersion = compareToVersionId
    ? await prisma.pageVersion.findFirst({
        where: { id: compareToVersionId, workspaceId, pageId },
      })
    : await prisma.pageVersion.findFirst({
        where: {
          workspaceId,
          pageId,
          versionNumber: { lt: toVersion.versionNumber },
        },
        orderBy: [{ versionNumber: 'desc' }],
      });

  if (compareToVersionId && !fromVersion) {
    throw new NotFoundError('Comparison page version');
  }

  const useMarkdown = Boolean(
    toVersion.contentMarkdown.trim() && (!fromVersion || fromVersion.contentMarkdown.trim()),
  );
  const oldBody = fromVersion
    ? useMarkdown
      ? fromVersion.contentMarkdown
      : htmlToPlainText(fromVersion.contentHtml)
    : '';
  const newBody = useMarkdown ? toVersion.contentMarkdown : htmlToPlainText(toVersion.contentHtml);

  return {
    pageId,
    fromVersion: fromVersion
      ? {
          id: fromVersion.id,
          versionNumber: fromVersion.versionNumber,
          title: fromVersion.title,
          createdAt: fromVersion.createdAt.toISOString(),
        }
      : null,
    toVersion: {
      id: toVersion.id,
      versionNumber: toVersion.versionNumber,
      title: toVersion.title,
      createdAt: toVersion.createdAt.toISOString(),
    },
    titleChanged: fromVersion ? fromVersion.title !== toVersion.title : false,
    lines: computeVersionLineDiff(oldBody, newBody),
  };
}

export async function restorePageVersion(
  workspaceId: string,
  memberId: string,
  permissions: readonly Permission[],
  pageId: string,
  versionId: string,
): Promise<PageDetailDto> {
  const version = await prisma.pageVersion.findFirst({
    where: { id: versionId, workspaceId, pageId },
  });
  if (!version) {
    throw new NotFoundError('Page version');
  }

  return updatePage(workspaceId, memberId, permissions, pageId, {
    title: version.title,
    contentHtml: version.contentHtml,
    contentMarkdown: version.contentMarkdown,
    changeSummary: `Restored from v${version.versionNumber}`,
  });
}

export async function createPageComment(
  workspaceId: string,
  memberId: string,
  permissions: readonly Permission[],
  pageId: string,
  input: CreatePageCommentInput,
): Promise<PageCommentDto> {
  const page = await prisma.page.findFirst({
    where: { id: pageId, workspaceId, deletedAt: null },
    select: { id: true, teamId: true, status: true },
  });
  if (!page) {
    throw new NotFoundError('Knowledge base page');
  }
  const memberTeamIds = await getMemberTeamIdSet(workspaceId, memberId);
  if (!canMemberAccessPage(page, memberTeamIds, permissions)) {
    throw new ForbiddenError('You do not have access to comment on this page');
  }

  if (input.parentCommentId) {
    const parentComment = await prisma.comment.findFirst({
      where: { id: input.parentCommentId, workspaceId, pageId, deletedAt: null },
      select: { id: true },
    });
    if (!parentComment) {
      throw new NotFoundError('Parent comment');
    }
  }

  const created = await prisma.comment.create({
    data: {
      workspaceId,
      pageId,
      authorId: memberId,
      parentCommentId: input.parentCommentId ?? null,
      content: input.content,
    },
    include: { author: { include: hrPersonInclude } },
  });

  return toPageCommentDto(created);
}

export async function deletePageComment(
  workspaceId: string,
  memberId: string,
  permissions: readonly Permission[],
  pageId: string,
  commentId: string,
): Promise<void> {
  const existing = await prisma.comment.findFirst({
    where: { id: commentId, workspaceId, pageId, deletedAt: null },
    select: { id: true, authorId: true },
  });
  if (!existing) {
    throw new NotFoundError('Comment');
  }

  const canPublish = permissions.includes(PERMISSIONS.KB_PUBLISH);
  if (!canPublish && existing.authorId !== memberId) {
    throw new ForbiddenError('Only the comment author or a KB publisher can remove this comment');
  }

  await prisma.comment.update({
    where: { id: existing.id },
    data: { deletedAt: new Date() },
  });
}
