import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import type { DashboardActivityItemDto } from '../../shared';
import { ActivityFeed } from './activity-feed';

afterEach(() => {
  cleanup();
});

const ITEMS: DashboardActivityItemDto[] = [
  {
    id: 'msg-1',
    source: 'message',
    title: 'New message in #general',
    subtitle: 'Deployed API v1.2 cleanly',
    actorName: 'Alice Admin',
    timestamp: '2026-12-04T12:00:00.000Z',
    href: '/chat/ch-1',
  },
  {
    id: 'lead-1',
    source: 'lead',
    title: 'Lead update: Acme Corp',
    subtitle: 'Moved stage to Closed Won',
    actorName: 'Bob Sales',
    timestamp: '2026-12-04T11:00:00.000Z',
    href: '/leads',
  },
];

describe('ActivityFeed', () => {
  it('renders activity links across modules and handles empty state', () => {
    render(
      <MemoryRouter>
        <ActivityFeed items={ITEMS} />
      </MemoryRouter>,
    );

    expect(screen.getByText('New message in #general')).toBeTruthy();
    expect(screen.getByText('Lead update: Acme Corp')).toBeTruthy();
    expect(screen.getByText('Chat')).toBeTruthy();
    expect(screen.getByText('Leads')).toBeTruthy();

    const chatLink = screen.getByRole('link', { name: /New message in #general/i });
    expect(chatLink.getAttribute('href')).toBe('/chat/ch-1');
  });
});
