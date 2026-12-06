import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { NOTIFICATION_EVENT_CATALOG, type NotificationPreferenceDto } from '../../shared';
import { NotificationPreferencesCard } from './notification-preferences-card';

afterEach(() => {
  cleanup();
});

const INITIAL_PREFS: NotificationPreferenceDto[] = NOTIFICATION_EVENT_CATALOG.slice(0, 2).map(
  (meta) => ({
    eventType: meta.type,
    label: meta.label,
    description: meta.description,
    inAppEnabled: meta.defaultInApp,
    emailEnabled: meta.defaultEmail,
    pushEnabled: meta.defaultPush,
  }),
);

describe('NotificationPreferencesCard', () => {
  it('toggles channel checkboxes per event type and saves updated preferences', async () => {
    const onSave = vi
      .fn<(prefs: NotificationPreferenceDto[]) => Promise<void>>()
      .mockResolvedValue(undefined);

    render(
      <NotificationPreferencesCard
        preferences={INITIAL_PREFS}
        isLoading={false}
        isSaving={false}
        onSave={onSave}
      />,
    );

    const emailCheckbox = screen.getByLabelText<HTMLInputElement>('Chat @Mentions email');
    expect(emailCheckbox.checked).toBe(false);

    fireEvent.click(emailCheckbox);
    expect(emailCheckbox.checked).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Save Preferences' }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(1);
    });

    const saved = onSave.mock.calls[0]?.[0];
    expect(saved?.[0]?.emailEnabled).toBe(true);
    expect(screen.getByText('Notification preferences saved.')).toBeTruthy();
  });
});
