import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ChannelDto } from '../../shared';
import { ChannelListSidebar } from './channel-list-sidebar';

afterEach(() => {
  cleanup();
});

function makeChannel(overrides: Partial<ChannelDto> & { id: string; name: string }): ChannelDto {
  return {
    workspaceId: 'ws-1',
    teamId: null,
    teamName: null,
    slug: overrides.name.toLowerCase(),
    topic: null,
    type: 'public',
    dmKey: null,
    isArchived: false,
    isMember: true,
    memberCount: 3,
    unreadCount: 0,
    lastReadAt: null,
    lastMessageAt: null,
    participants: [],
    createdById: 'm-1',
    createdAt: '2026-11-28T00:00:00.000Z',
    updatedAt: '2026-11-28T00:00:00.000Z',
    ...overrides,
  };
}

describe('ChannelListSidebar', () => {
  it('groups channels by team, shows unread badges and DM participants, and handles channel selection', async () => {
    const user = userEvent.setup();
    const onSelectChannel = vi.fn();

    const general = makeChannel({ id: 'ch-gen', name: 'general', unreadCount: 4 });
    const eng = makeChannel({
      id: 'ch-eng',
      name: 'engineering',
      teamId: 't-1',
      teamName: 'Engineering',
    });
    const dm = makeChannel({
      id: 'ch-dm',
      name: 'Direct Message',
      type: 'dm',
      participants: [
        {
          memberId: 'm-me',
          userId: 'u-1',
          name: 'Me',
          email: 'me@example.com',
          avatarUrl: null,
          joinedAt: '2026-11-28T00:00:00.000Z',
        },
        {
          memberId: 'm-bob',
          userId: 'u-2',
          name: 'Bob Online',
          email: 'bob@example.com',
          avatarUrl: null,
          joinedAt: '2026-11-28T00:00:00.000Z',
        },
      ],
    });

    render(
      <ChannelListSidebar
        channels={[eng, general, dm]}
        activeChannelId="ch-gen"
        unreadByChannel={{ 'ch-gen': 4 }}
        onlineMemberIds={['m-bob']}
        currentMemberId="m-me"
        onSelectChannel={onSelectChannel}
      />,
    );

    expect(screen.getByText('Workspace Channels')).toBeInTheDocument();
    expect(screen.getByText('Engineering')).toBeInTheDocument();
    expect(screen.getByText('Direct Messages')).toBeInTheDocument();
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.getByText('Bob Online')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /engineering/i }));
    expect(onSelectChannel).toHaveBeenCalledWith(eng);
  });
});
