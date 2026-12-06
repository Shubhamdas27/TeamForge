import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { type GoogleCalendarSyncResultDto } from '../../shared';
import { GoogleCalendarCard } from './google-calendar-card';

afterEach(() => {
  cleanup();
});

describe('GoogleCalendarCard', () => {
  it('displays sync preview counts when triggering ICS sync fallback', async () => {
    const syncResponse: GoogleCalendarSyncResultDto = {
      syncedEvents: 4,
      leavesSynced: 2,
      holidaysSynced: 2,
      mode: 'ics_preview',
      icsContent: 'BEGIN:VCALENDAR\r\nEND:VCALENDAR',
      lastSyncedAt: '2026-12-05T00:00:00.000Z',
    };

    const onSyncNow = vi.fn().mockResolvedValue(syncResponse);

    render(
      <GoogleCalendarCard
        status={{
          oauthConfigured: false,
          connected: false,
          googleEmail: null,
          calendarId: 'primary',
          syncLeaves: true,
          syncHolidays: true,
          lastSyncedAt: null,
          lastSyncError: null,
          lastSyncedCount: 0,
          tokenExpiresAt: null,
        }}
        isLoading={false}
        isConnecting={false}
        isSyncing={false}
        isDisconnecting={false}
        onConnect={vi.fn().mockResolvedValue({ authUrl: 'https://accounts.google.com/auth' })}
        onUpdateSettings={vi.fn().mockResolvedValue(undefined)}
        onSyncNow={onSyncNow}
        onDisconnect={vi.fn().mockResolvedValue(undefined)}
      />,
    );

    fireEvent.click(screen.getByText('Sync / Export ICS'));

    await waitFor(() => {
      expect(onSyncNow).toHaveBeenCalledWith({
        syncLeaves: true,
        syncHolidays: true,
      });
    });

    expect(
      screen.getByText(/Prepared 4 event\(s\) \(2 leave\(s\), 2 holiday\(s\)\)/i),
    ).toBeTruthy();
    expect(screen.getByText('Download .ics')).toBeTruthy();
  });
});
