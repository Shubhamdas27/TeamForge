import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { DASHBOARD_DATE_PRESETS } from '../../shared';
import { DateRangePicker } from './date-range-picker';

afterEach(() => {
  cleanup();
});

describe('DateRangePicker', () => {
  it('switches presets, exposes custom date inputs when selected, and triggers refresh', () => {
    const onPresetChange = vi.fn();
    const onCustomRangeChange = vi.fn();
    const onRefresh = vi.fn();

    const { rerender } = render(
      <DateRangePicker
        preset={DASHBOARD_DATE_PRESETS.THIRTY_DAYS}
        startDate="2026-11-05"
        endDate="2026-12-04"
        onPresetChange={onPresetChange}
        onCustomRangeChange={onCustomRangeChange}
        onRefresh={onRefresh}
      />,
    );

    fireEvent.click(screen.getByText('7D'));
    expect(onPresetChange).toHaveBeenCalledWith(DASHBOARD_DATE_PRESETS.SEVEN_DAYS);

    fireEvent.click(screen.getByLabelText('Refresh metrics'));
    expect(onRefresh).toHaveBeenCalled();

    rerender(
      <DateRangePicker
        preset={DASHBOARD_DATE_PRESETS.CUSTOM}
        startDate="2026-11-05"
        endDate="2026-12-04"
        onPresetChange={onPresetChange}
        onCustomRangeChange={onCustomRangeChange}
        onRefresh={onRefresh}
      />,
    );

    fireEvent.change(screen.getByLabelText('Start date'), { target: { value: '2026-11-10' } });
    expect(onCustomRangeChange).toHaveBeenCalledWith('2026-11-10', '2026-12-04');
  });
});
