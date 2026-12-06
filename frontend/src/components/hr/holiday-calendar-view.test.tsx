import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { HolidayDto } from '../../shared';

vi.mock('@clerk/react', () => ({
  useAuth: () => ({ getToken: vi.fn().mockResolvedValue('test-token'), isSignedIn: true }),
}));

import { HolidayCalendarView } from './holiday-calendar-view';

afterEach(() => {
  cleanup();
});

describe('HolidayCalendarView', () => {
  it('renders monthly calendar grid, holidays for the current month, and admin Add Holiday button', () => {
    const todayIso = new Date().toISOString().slice(0, 10);
    const holidays: HolidayDto[] = [
      {
        id: 'hol-1',
        workspaceId: 'ws-1',
        name: 'TeamForge Day',
        date: todayIso,
        isRegional: false,
        region: null,
        description: 'Annual celebration',
        createdAt: '2026-11-28T00:00:00.000Z',
        updatedAt: '2026-11-28T00:00:00.000Z',
      },
    ];

    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <HolidayCalendarView holidays={holidays} isLoading={false} canManageHr={true} />
      </QueryClientProvider>,
    );

    expect(screen.getAllByText('TeamForge Day').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('button', { name: /Add Holiday/i })).toBeInTheDocument();
    expect(screen.getByText('Company-wide')).toBeInTheDocument();
  });
});
