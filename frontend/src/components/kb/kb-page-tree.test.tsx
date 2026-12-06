import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PAGE_STATUSES, type PageTreeNodeDto, type TeamSummaryDto } from '../../shared';
import { KbPageTree } from './kb-page-tree';

afterEach(() => {
  cleanup();
});

function makePageNode(overrides: Partial<PageTreeNodeDto> = {}): PageTreeNodeDto {
  return {
    id: 'page-1',
    workspaceId: 'ws-1',
    title: 'Engineering Handbook',
    slug: 'engineering-handbook',
    icon: null,
    parentId: null,
    teamId: null,
    teamName: null,
    status: PAGE_STATUSES.PUBLISHED,
    isPinnedAnnouncement: false,
    announcementExpiresAt: null,
    versionCount: 1,
    authorId: 'mem-1',
    author: {
      memberId: 'mem-1',
      userId: 'usr-1',
      name: 'Alice',
      email: 'alice@example.com',
      avatarUrl: null,
    },
    updatedById: 'mem-1',
    updatedBy: {
      memberId: 'mem-1',
      userId: 'usr-1',
      name: 'Alice',
      email: 'alice@example.com',
      avatarUrl: null,
    },
    reviewerId: null,
    reviewer: null,
    publishedAt: '2026-12-01T10:00:00.000Z',
    createdAt: '2026-12-01T10:00:00.000Z',
    updatedAt: '2026-12-01T10:00:00.000Z',
    children: [],
    ...overrides,
  };
}

const TEAMS: TeamSummaryDto[] = [
  {
    id: 'team-eng',
    workspaceId: 'ws-1',
    name: 'Engineering',
    description: null,
    parentTeamId: null,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    memberCount: 4,
  },
];

describe('KbPageTree', () => {
  it('groups workspace-wide and team-scoped pages and supports selecting and collapsing nested children', () => {
    const onSelectPage = vi.fn<(pageId: string) => void>();
    const onCreatePage = vi.fn<(parentId: string | null) => void>();

    const workspaceRoot = makePageNode({
      id: 'ws-root',
      title: 'Company Onboarding',
      children: [
        makePageNode({
          id: 'ws-child',
          title: 'Day One Checklist',
          parentId: 'ws-root',
          status: PAGE_STATUSES.IN_REVIEW,
        }),
      ],
    });

    const teamRoot = makePageNode({
      id: 'team-root',
      title: 'Deployment Runbook',
      teamId: 'team-eng',
      teamName: 'Engineering',
      status: PAGE_STATUSES.DRAFT,
    });

    render(
      <KbPageTree
        nodes={[workspaceRoot, teamRoot]}
        teams={TEAMS}
        isLoading={false}
        selectedPageId="ws-root"
        filterTeamId=""
        onFilterTeamChange={vi.fn()}
        onSelectPage={onSelectPage}
        onCreatePage={onCreatePage}
        canWrite={true}
      />,
    );

    expect(screen.getByText('Workspace Wiki')).toBeTruthy();
    expect(screen.getByText('Team Docs')).toBeTruthy();
    expect(screen.getByText('Company Onboarding')).toBeTruthy();
    expect(screen.getByText('Day One Checklist')).toBeTruthy();
    expect(screen.getByText('Deployment Runbook')).toBeTruthy();

    fireEvent.click(screen.getByText('Deployment Runbook'));
    expect(onSelectPage).toHaveBeenCalledWith('team-root');

    fireEvent.click(screen.getByLabelText('Collapse Company Onboarding'));
    expect(screen.queryByText('Day One Checklist')).toBeNull();

    fireEvent.click(screen.getByLabelText('Expand Company Onboarding'));
    expect(screen.getByText('Day One Checklist')).toBeTruthy();

    fireEvent.click(screen.getByLabelText('New root page'));
    expect(onCreatePage).toHaveBeenCalledWith(null);
  });
});
