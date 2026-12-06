import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NOTIFICATION_TYPES, type NotificationDto } from '../../shared';
import { NotificationCenterView } from './notification-center';

afterEach(() => {
  cleanup();
});

const SAMPLE_ITEMS: NotificationDto[] = [
  {
    id: 'n-1',
    workspaceId: 'ws-1',
    memberId: 'mem-1',
    type: NOTIFICATION_TYPES.LEAVE_REVIEWED,
    title: 'Leave approved',
    body: 'HR approved your Annual Leave',
    href: '/hr',
    payload: {},
    isRead: false,
    readAt: null,
    createdAt: '2026-12-05T00:00:00.000Z',
  },
];

describe('NotificationCenterView', () => {
  it('shows unread badge count, marks single item read, and supports mark-all-read', () => {
    const onMarkRead = vi.fn();
    const onMarkAllRead = vi.fn();

    render(
      <MemoryRouter>
        <NotificationCenterView
          items={SAMPLE_ITEMS}
          unreadCount={3}
          isOpen={true}
          filterUnreadOnly={false}
          onToggleOpen={vi.fn()}
          onClose={vi.fn()}
          onToggleFilter={vi.fn()}
          onMarkRead={onMarkRead}
          onMarkAllRead={onMarkAllRead}
        />
      </MemoryRouter>,
    );

    expect(screen.getByLabelText('3 unread notifications')).toBeTruthy();
    expect(screen.getByText('Leave approved')).toBeTruthy();

    fireEvent.click(screen.getByText('Leave approved'));
    expect(onMarkRead).toHaveBeenCalledWith('n-1', '/hr');

    fireEvent.click(screen.getByText('Mark all read'));
    expect(onMarkAllRead).toHaveBeenCalled();
  });
});
