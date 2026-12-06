import { Calendar, RefreshCw } from 'lucide-react';
import { SegmentedControl, SegmentedControlItem } from '@/components/boardui';
import { Button, Input } from '@/components/ui';
import { DASHBOARD_DATE_PRESETS, type DashboardDatePreset } from '../../shared';
import { cn } from '../../utils/cn';

const PRESET_OPTIONS: readonly { value: DashboardDatePreset; label: string }[] = [
  { value: DASHBOARD_DATE_PRESETS.SEVEN_DAYS, label: '7D' },
  { value: DASHBOARD_DATE_PRESETS.THIRTY_DAYS, label: '30D' },
  { value: DASHBOARD_DATE_PRESETS.NINETY_DAYS, label: '90D' },
  { value: DASHBOARD_DATE_PRESETS.CUSTOM, label: 'Custom' },
];

export interface DateRangePickerProps {
  preset: DashboardDatePreset;
  startDate: string;
  endDate: string;
  isFetching?: boolean;
  onPresetChange: (preset: DashboardDatePreset) => void;
  onCustomRangeChange: (startDate: string, endDate: string) => void;
  onRefresh: () => void;
}

export function DateRangePicker({
  preset,
  startDate,
  endDate,
  isFetching = false,
  onPresetChange,
  onCustomRangeChange,
  onRefresh,
}: DateRangePickerProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <SegmentedControl
        aria-label="Date range presets"
        selectedKeys={[preset]}
        onSelectionChange={(keys) => {
          const next = keys.values().next().value;
          if (typeof next === 'string') {
            onPresetChange(next as DashboardDatePreset);
          }
        }}
      >
        {PRESET_OPTIONS.map((opt) => (
          <SegmentedControlItem key={opt.value} id={opt.value}>
            {opt.label}
          </SegmentedControlItem>
        ))}
      </SegmentedControl>

      {preset === DASHBOARD_DATE_PRESETS.CUSTOM ? (
        <div className="flex items-center gap-1.5">
          <Input
            type="date"
            aria-label="Start date"
            value={startDate}
            max={endDate}
            onChange={(event) => {
              onCustomRangeChange(event.target.value, endDate);
            }}
            className="h-8 w-36 text-xs"
          />
          <span className="text-xs text-text-muted">to</span>
          <Input
            type="date"
            aria-label="End date"
            value={endDate}
            min={startDate}
            onChange={(event) => {
              onCustomRangeChange(startDate, event.target.value);
            }}
            className="h-8 w-36 text-xs"
          />
        </div>
      ) : (
        <div className="flex h-9 items-center gap-1.5 rounded-md border border-border bg-neutral px-2.5 text-xs text-text-secondary">
          <Calendar className="h-3.5 w-3.5 text-on-surface-muted" />
          <span>
            {startDate} — {endDate}
          </span>
        </div>
      )}

      <Button
        variant="secondary"
        size="sm"
        aria-label="Refresh metrics"
        onClick={onRefresh}
        disabled={isFetching}
      >
        <RefreshCw className={cn('h-3.5 w-3.5', isFetching && 'animate-spin')} />
      </Button>
    </div>
  );
}
