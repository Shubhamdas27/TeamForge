import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AnnouncementDto } from '../../shared';
import { KbAnnouncementsBanner } from './kb-announcements-banner';

afterEach(() => {
  cleanup();
});

const ANNOUNCEMENTS: AnnouncementDto[] = [
  {
    id: 'ann-1',
    title: 'Q4 Security Audit Window',
    slug: 'q4-security-audit',
    icon: null,
    teamId: null,
    teamName: null,
    excerpt: 'Freeze begins Friday at 18:00 UTC.',
    announcementExpiresAt: null,
    publishedAt: '2026-12-01T09:00:00.000Z',
    updatedAt: '2026-12-01T09:00:00.000Z',
    author: {
      memberId: 'mem-1',
      userId: 'usr-1',
      name: 'Alice',
      email: 'alice@example.com',
      avatarUrl: null,
    },
  },
  {
    id: 'ann-2',
    title: 'Frontend Upgrade Notes',
    slug: 'frontend-upgrade-notes',
    icon: null,
    teamId: 'team-fe',
    teamName: 'Frontend Team',
    excerpt: 'React Router v7 migration notes.',
    announcementExpiresAt: null,
    publishedAt: '2026-12-01T11:00:00.000Z',
    updatedAt: '2026-12-01T11:00:00.000Z',
    author: {
      memberId: 'mem-2',
      userId: 'usr-2',
      name: 'Bob',
      email: 'bob@example.com',
      avatarUrl: null,
    },
  },
];

describe('KbAnnouncementsBanner', () => {
  it('displays workspace and team announcements, selects on click, and dismisses individually', () => {
    const onSelectAnnouncement = vi.fn<(pageId: string) => void>();

    render(
      <KbAnnouncementsBanner
        announcements={ANNOUNCEMENTS}
        onSelectAnnouncement={onSelectAnnouncement}
      />,
    );

    expect(screen.getByText('Workspace Announcement')).toBeTruthy();
    expect(screen.getByText('Frontend Team')).toBeTruthy();

    fireEvent.click(screen.getByText('Q4 Security Audit Window'));
    expect(onSelectAnnouncement).toHaveBeenCalledWith('ann-1');

    fireEvent.click(screen.getByLabelText('Dismiss announcement Q4 Security Audit Window'));
    expect(screen.queryByText('Q4 Security Audit Window')).toBeNull();
    expect(screen.getByText('Frontend Upgrade Notes')).toBeTruthy();
  });
});
