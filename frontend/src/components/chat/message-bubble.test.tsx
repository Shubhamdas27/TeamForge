import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { MessageDto } from '../../shared';
import { MessageBubble } from './message-bubble';

afterEach(() => {
  cleanup();
});

function makeMessage(overrides: Partial<MessageDto> = {}): MessageDto {
  return {
    id: 'msg-1',
    workspaceId: 'ws-1',
    channelId: 'ch-1',
    authorId: 'member-1',
    author: {
      memberId: 'member-1',
      userId: 'user-1',
      name: 'Alice Dev',
      email: 'alice@example.com',
      avatarUrl: null,
    },
    threadParentId: null,
    content: 'Ship **v2** using `npm test`',
    attachments: [],
    mentions: [],
    reactions: [{ emoji: '👍', count: 2, memberIds: ['member-1', 'member-2'] }],
    replyCount: 3,
    isPinned: false,
    pinnedById: null,
    pinnedAt: null,
    editedAt: null,
    createdAt: '2026-11-28T10:15:00.000Z',
    updatedAt: '2026-11-28T10:15:00.000Z',
    ...overrides,
  };
}

describe('MessageBubble', () => {
  it('renders formatted markdown content, reactions, and reply indicator', async () => {
    const user = userEvent.setup();
    const onToggleReaction = vi.fn();
    const onReply = vi.fn();

    render(
      <MessageBubble
        message={makeMessage()}
        currentMemberId="member-1"
        canModerate={false}
        onToggleReaction={onToggleReaction}
        onReply={onReply}
      />,
    );

    expect(screen.getByText('Alice Dev')).toBeInTheDocument();
    expect(screen.getByText('v2')).toBeInTheDocument();
    expect(screen.getByText('npm test')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /👍/ }));
    expect(onToggleReaction).toHaveBeenCalledWith('msg-1', '👍');

    await user.click(screen.getByText('3 replies'));
    expect(onReply).toHaveBeenCalledTimes(1);
  });

  it('shows edit action for author and pin action for moderators', () => {
    const { rerender } = render(
      <MessageBubble
        message={makeMessage()}
        currentMemberId="member-1"
        canModerate={false}
        onToggleReaction={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onTogglePin={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Edit message' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete message' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Pin message' })).not.toBeInTheDocument();

    rerender(
      <MessageBubble
        message={makeMessage()}
        currentMemberId="member-2"
        canModerate={true}
        onToggleReaction={vi.fn()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
        onTogglePin={vi.fn()}
      />,
    );

    expect(screen.queryByRole('button', { name: 'Edit message' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pin message' })).toBeInTheDocument();
  });
});
