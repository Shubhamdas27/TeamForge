import { PAGE_STATUSES, PERMISSIONS } from '../shared/index.js';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { BadRequestError, ForbiddenError } from '../utils/errors.js';

const { prismaMock } = vi.hoisted(() => ({
  prismaMock: {
    team: {
      findFirst: vi.fn(),
    },
    teamMember: {
      findMany: vi.fn(),
    },
    template: {
      findFirst: vi.fn(),
    },
    page: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      updateMany: vi.fn(),
    },
    pageVersion: {
      create: vi.fn(),
      findFirst: vi.fn(),
    },
    comment: {
      findFirst: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    $transaction: vi.fn(),
  },
}));

vi.mock('../lib/prisma.js', () => ({
  prisma: prismaMock,
  createTenantPrisma: vi.fn(),
  pingDatabase: vi.fn(),
}));

import {
  buildPageTree,
  createPage,
  diffPageVersions,
  togglePageAnnouncement,
  transitionPageStatus,
  updatePage,
} from './pages.service.js';

describe('pages.service', () => {
  const workspaceId = '550e8400-e29b-41d4-a716-446655440000';
  const memberId = '550e8400-e29b-41d4-a716-446655440010';
  const teamId = '550e8400-e29b-41d4-a716-446655440020';
  const pageId = '550e8400-e29b-41d4-a716-446655440030';
  const childPageId = '550e8400-e29b-41d4-a716-446655440031';

  const makePerson = () => ({
    id: memberId,
    user: {
      id: 'u-1',
      firstName: 'Alex',
      lastName: 'Author',
      email: 'alex@example.com',
      avatarUrl: null,
    },
  });

  const makePageDetailRow = (overrides: Record<string, unknown> = {}) => ({
    id: pageId,
    workspaceId,
    parentId: null,
    teamId: null,
    title: 'Engineering Guide',
    slug: 'engineering-guide',
    icon: null,
    contentHtml: '<h2>Setup</h2><p>Run tests</p>',
    contentMarkdown: '## Setup\nRun tests',
    status: PAGE_STATUSES.DRAFT,
    versionCount: 1,
    isPinnedAnnouncement: false,
    announcementExpiresAt: null,
    authorId: memberId,
    updatedById: memberId,
    reviewerId: null,
    publishedAt: null,
    createdAt: new Date('2026-12-02T00:00:00.000Z'),
    updatedAt: new Date('2026-12-02T00:00:00.000Z'),
    team: null,
    author: makePerson(),
    updatedBy: makePerson(),
    reviewer: null,
    versions: [
      {
        id: 'ver-1',
        workspaceId,
        pageId,
        versionNumber: 1,
        title: 'Engineering Guide',
        contentHtml: '<h2>Setup</h2><p>Run tests</p>',
        contentMarkdown: '## Setup\nRun tests',
        changeSummary: 'Initial draft created',
        createdById: memberId,
        createdBy: makePerson(),
        createdAt: new Date('2026-12-02T00:00:00.000Z'),
      },
    ],
    comments: [],
    ...overrides,
  });

  beforeEach(() => {
    vi.clearAllMocks();
    prismaMock.teamMember.findMany.mockResolvedValue([]);
  });

  it('should build hierarchical page tree nesting children under parents cleanly', () => {
    const rootSummary = {
      ...makePageDetailRow(),
      teamName: null,
      author: {
        memberId,
        userId: 'u-1',
        name: 'Alex Author',
        email: 'alex@example.com',
        avatarUrl: null,
      },
      updatedBy: null,
      reviewer: null,
      announcementExpiresAt: null,
      publishedAt: null,
      createdAt: '2026-12-02T00:00:00.000Z',
      updatedAt: '2026-12-02T00:00:00.000Z',
    };
    const childSummary = {
      ...rootSummary,
      id: childPageId,
      parentId: pageId,
      title: 'Sub-guide',
    };

    const tree = buildPageTree([rootSummary, childSummary]);
    expect(tree).toHaveLength(1);
    expect(tree[0]?.children).toHaveLength(1);
    expect(tree[0]?.children[0]?.id).toBe(childPageId);
  });

  it('should sanitize HTML, create initial version 1, and enforce team scope on createPage', async () => {
    prismaMock.team.findFirst.mockResolvedValueOnce({ id: teamId });
    prismaMock.teamMember.findMany.mockResolvedValueOnce([]);

    await expect(
      createPage(workspaceId, memberId, [PERMISSIONS.KB_WRITE], {
        title: 'Private Team Doc',
        teamId,
      }),
    ).rejects.toThrow(ForbiddenError);

    prismaMock.page.findFirst.mockResolvedValueOnce(null); // slug unique check
    const txMock = {
      page: { create: vi.fn().mockResolvedValue({ id: pageId, title: 'Engineering Guide' }) },
      pageVersion: { create: vi.fn().mockResolvedValue({}) },
    };
    prismaMock.$transaction.mockImplementationOnce(
      (callback: (tx: typeof txMock) => Promise<unknown>) => callback(txMock),
    );
    prismaMock.teamMember.findMany.mockResolvedValueOnce([]);
    prismaMock.page.findFirst.mockResolvedValueOnce(makePageDetailRow());

    const created = await createPage(workspaceId, memberId, [PERMISSIONS.KB_WRITE], {
      title: 'Engineering Guide',
      contentHtml: '<h2>Setup</h2><script>alert(1)</script><p>Run tests</p>',
    });

    const pageCreateArg = txMock.page.create.mock.calls[0]?.[0] as {
      data: { contentHtml: string; versionCount: number };
    };
    expect(pageCreateArg.data.contentHtml).not.toContain('<script');
    expect(pageCreateArg.data.versionCount).toBe(1);
    expect(created.title).toBe('Engineering Guide');
    expect(created.versions).toHaveLength(1);
  });

  it('should block parent cycles and create new version when content changes on updatePage', async () => {
    prismaMock.page.findFirst.mockResolvedValueOnce(makePageDetailRow());
    prismaMock.teamMember.findMany.mockResolvedValueOnce([]);
    prismaMock.page.findMany.mockResolvedValueOnce([
      { id: pageId, parentId: null },
      { id: childPageId, parentId: pageId },
    ]);

    await expect(
      updatePage(workspaceId, memberId, [PERMISSIONS.KB_WRITE], pageId, {
        parentId: childPageId,
      }),
    ).rejects.toThrow(BadRequestError);

    prismaMock.page.findFirst.mockResolvedValueOnce(makePageDetailRow());
    prismaMock.teamMember.findMany.mockResolvedValueOnce([]);

    const txMock = {
      page: { update: vi.fn().mockResolvedValue({}) },
      pageVersion: { create: vi.fn().mockResolvedValue({}) },
    };
    prismaMock.$transaction.mockImplementationOnce(
      (callback: (tx: typeof txMock) => Promise<void>) => callback(txMock),
    );
    prismaMock.teamMember.findMany.mockResolvedValueOnce([]);
    prismaMock.page.findFirst.mockResolvedValueOnce(
      makePageDetailRow({ versionCount: 2, contentMarkdown: '## Setup\nRun unit tests' }),
    );

    const updated = await updatePage(workspaceId, memberId, [PERMISSIONS.KB_WRITE], pageId, {
      contentMarkdown: '## Setup\nRun unit tests',
    });

    const verCreateArg = txMock.pageVersion.create.mock.calls[0]?.[0] as {
      data: { versionNumber: number };
    };
    expect(verCreateArg.data.versionNumber).toBe(2);
    expect(updated.versionCount).toBe(2);
  });

  it('should enforce publishing permissions and allow pinning only published pages', async () => {
    prismaMock.page.findFirst.mockResolvedValueOnce(makePageDetailRow());

    await expect(
      transitionPageStatus(workspaceId, memberId, [PERMISSIONS.KB_WRITE], pageId, {
        status: PAGE_STATUSES.PUBLISHED,
      }),
    ).rejects.toThrow(ForbiddenError);

    prismaMock.page.findFirst.mockResolvedValueOnce(makePageDetailRow());
    prismaMock.page.update.mockResolvedValueOnce({});
    prismaMock.page.findFirst.mockResolvedValueOnce(
      makePageDetailRow({ status: PAGE_STATUSES.PUBLISHED }),
    );

    const published = await transitionPageStatus(
      workspaceId,
      memberId,
      [PERMISSIONS.KB_PUBLISH],
      pageId,
      { status: PAGE_STATUSES.PUBLISHED },
    );
    expect(published.status).toBe(PAGE_STATUSES.PUBLISHED);

    prismaMock.page.findFirst.mockResolvedValueOnce(
      makePageDetailRow({ status: PAGE_STATUSES.DRAFT }),
    );
    await expect(
      togglePageAnnouncement(workspaceId, memberId, [PERMISSIONS.KB_PUBLISH], pageId, {
        isPinnedAnnouncement: true,
      }),
    ).rejects.toThrow(BadRequestError);
  });

  it('should diff target version against its previous version accurately', async () => {
    prismaMock.page.findFirst.mockResolvedValueOnce({
      id: pageId,
      teamId: null,
      status: PAGE_STATUSES.PUBLISHED,
    });
    prismaMock.pageVersion.findFirst
      .mockResolvedValueOnce({
        id: 'ver-2',
        versionNumber: 2,
        title: 'Engineering Guide',
        contentHtml: '',
        contentMarkdown: '# Setup\nStep A\nStep B',
        createdAt: new Date('2026-12-02T02:00:00.000Z'),
      })
      .mockResolvedValueOnce({
        id: 'ver-1',
        versionNumber: 1,
        title: 'Engineering Guide',
        contentHtml: '',
        contentMarkdown: '# Setup\nStep A',
        createdAt: new Date('2026-12-02T01:00:00.000Z'),
      });

    const diff = await diffPageVersions(
      workspaceId,
      memberId,
      [PERMISSIONS.KB_READ],
      pageId,
      'ver-2',
    );

    expect(diff.fromVersion?.versionNumber).toBe(1);
    expect(diff.toVersion.versionNumber).toBe(2);
    expect(diff.lines).toContainEqual({
      type: 'added',
      lineNumberOld: null,
      lineNumberNew: 3,
      text: 'Step B',
    });
  });
});
