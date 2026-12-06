import { type TeamTreeNodeDto } from '@/shared';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { TeamTreeNav } from './team-tree-nav';

const SAMPLE_TREE: TeamTreeNodeDto[] = [
  {
    id: 'team-root',
    workspaceId: 'ws-1',
    name: 'Engineering',
    description: null,
    parentTeamId: null,
    memberCount: 5,
    createdAt: '2026-11-28T00:00:00.000Z',
    updatedAt: '2026-11-28T00:00:00.000Z',
    children: [
      {
        id: 'team-child',
        workspaceId: 'ws-1',
        name: 'Platform',
        description: null,
        parentTeamId: 'team-root',
        memberCount: 2,
        createdAt: '2026-11-28T00:00:00.000Z',
        updatedAt: '2026-11-28T00:00:00.000Z',
        children: [],
      },
    ],
  },
];

describe('TeamTreeNav', () => {
  it('should render nested teams and toggle branch visibility', async () => {
    const user = userEvent.setup();

    render(
      <MemoryRouter>
        <TeamTreeNav nodes={SAMPLE_TREE} />
      </MemoryRouter>,
    );

    expect(screen.getByRole('link', { name: 'Engineering' })).toHaveAttribute(
      'href',
      '/teams/team-root',
    );
    expect(screen.getByRole('link', { name: 'Platform' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Collapse Engineering' }));
    expect(screen.queryByRole('link', { name: 'Platform' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Expand Engineering' }));
    expect(screen.getByRole('link', { name: 'Platform' })).toBeInTheDocument();
  });
});
