import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  DASHBOARD_WIDGET_IDS,
  DEFAULT_DASHBOARD_WIDGETS,
  type DashboardWidgetPreferenceDto,
} from '../../shared';
import { WidgetConfigModal } from './widget-config-modal';

afterEach(() => {
  cleanup();
});

const INITIAL_WIDGETS: DashboardWidgetPreferenceDto[] = DEFAULT_DASHBOARD_WIDGETS.map((meta) => ({
  id: meta.id,
  enabled: meta.defaultEnabled,
  position: meta.defaultPosition,
}));

describe('WidgetConfigModal', () => {
  it('toggles visibility, reorders widgets, and persists layout on Save Layout', async () => {
    const onClose = vi.fn();
    const onSave = vi
      .fn<(widgets: DashboardWidgetPreferenceDto[]) => Promise<void>>()
      .mockResolvedValue(undefined);

    render(
      <WidgetConfigModal
        open={true}
        onClose={onClose}
        widgets={INITIAL_WIDGETS}
        isSaving={false}
        onSave={onSave}
      />,
    );

    const checkboxes = screen.getAllByRole('checkbox');
    expect(checkboxes).toHaveLength(INITIAL_WIDGETS.length);
    const firstCheckbox = checkboxes[0];
    expect(firstCheckbox).toBeDefined();
    if (firstCheckbox) {
      fireEvent.click(firstCheckbox);
    }

    fireEvent.click(screen.getByLabelText('Move Leave Summary up'));
    fireEvent.click(screen.getByRole('button', { name: 'Save Layout' }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledTimes(1);
    });

    const submitted = onSave.mock.calls[0]?.[0];
    expect(submitted?.[0]).toEqual({
      id: DASHBOARD_WIDGET_IDS.LEAVE_SUMMARY,
      enabled: true,
      position: 0,
    });
    expect(submitted?.[1]).toEqual({
      id: DASHBOARD_WIDGET_IDS.TEAM_OVERVIEW,
      enabled: false,
      position: 1,
    });
    expect(onClose).toHaveBeenCalled();
  });
});
