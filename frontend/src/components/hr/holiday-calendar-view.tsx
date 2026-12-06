import { useMemo, useState, type SubmitEvent } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Globe2, Plus, Trash2 } from 'lucide-react';
import type { HolidayDto } from '../../shared';
import { useCreateHolidayMutation, useDeleteHolidayMutation } from '../../hooks/use-hr';
import { cn } from '../../utils/cn';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Input, Modal } from '@/components/ui';
import { buildMonthCalendarGrid } from './hr-utils';

export interface HolidayCalendarViewProps {
  holidays: HolidayDto[];
  isLoading: boolean;
  canManageHr: boolean;
}

const WEEKDAY_HEADERS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function HolidayCalendarView({
  holidays,
  isLoading,
  canManageHr,
}: HolidayCalendarViewProps) {
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getUTCFullYear());
  const [viewMonth0, setViewMonth0] = useState(now.getUTCMonth());
  const [modalOpen, setModalOpen] = useState(false);

  const [name, setName] = useState('');
  const [date, setDate] = useState(now.toISOString().slice(0, 10));
  const [isRegional, setIsRegional] = useState(false);
  const [region, setRegion] = useState('');
  const [description, setDescription] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const createHoliday = useCreateHolidayMutation();
  const deleteHoliday = useDeleteHolidayMutation();

  const monthLabel = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(viewYear, viewMonth0, 1)));

  const cells = useMemo(() => buildMonthCalendarGrid(viewYear, viewMonth0), [viewYear, viewMonth0]);

  const holidaysByDate = useMemo(() => {
    const map = new Map<string, HolidayDto[]>();
    for (const h of holidays) {
      const existing = map.get(h.date) ?? [];
      existing.push(h);
      map.set(h.date, existing);
    }
    return map;
  }, [holidays]);

  const monthPrefix = `${viewYear}-${String(viewMonth0 + 1).padStart(2, '0')}-`;
  const monthHolidays = holidays.filter((h) => h.date.startsWith(monthPrefix));

  const goPrevMonth = () => {
    if (viewMonth0 === 0) {
      setViewYear((y) => y - 1);
      setViewMonth0(11);
    } else {
      setViewMonth0((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth0 === 11) {
      setViewYear((y) => y + 1);
      setViewMonth0(0);
    } else {
      setViewMonth0((m) => m + 1);
    }
  };

  const resetForm = () => {
    setName('');
    setDate(now.toISOString().slice(0, 10));
    setIsRegional(false);
    setRegion('');
    setDescription('');
    setErrorMessage(null);
  };

  const handleSubmit = async (event: SubmitEvent) => {
    event.preventDefault();
    setErrorMessage(null);
    if (isRegional && !region.trim()) {
      setErrorMessage('Enter a region code or name for regional holidays');
      return;
    }

    try {
      await createHoliday.mutateAsync({
        name: name.trim(),
        date,
        isRegional,
        region: isRegional ? region.trim() : null,
        description: description.trim() ? description.trim() : null,
      });
      resetForm();
      setModalOpen(false);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Failed to create holiday');
    }
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader className="mb-4 flex-row flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CalendarDays className="h-4 w-4 text-accent" />
            <CardTitle>{monthLabel}</CardTitle>
          </div>
          <div className="flex items-center gap-1.5">
            <Button variant="secondary" size="sm" aria-label="Previous month" onClick={goPrevMonth}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setViewYear(now.getUTCFullYear());
                setViewMonth0(now.getUTCMonth());
              }}
            >
              Today
            </Button>
            <Button variant="secondary" size="sm" aria-label="Next month" onClick={goNextMonth}>
              <ChevronRight className="h-4 w-4" />
            </Button>
            {canManageHr ? (
              <Button
                size="sm"
                onClick={() => {
                  setModalOpen(true);
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Holiday</span>
              </Button>
            ) : null}
          </div>
        </CardHeader>

        <CardContent>
          <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-text-muted">
            {WEEKDAY_HEADERS.map((day) => (
              <div key={day} className="py-1.5">
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {cells.map((cell) => {
              const dayHolidays = holidaysByDate.get(cell.isoDate) ?? [];
              return (
                <div
                  key={cell.isoDate}
                  className={cn(
                    'min-h-[78px] rounded-md border p-1.5 text-left transition-colors',
                    cell.inMonth
                      ? cell.isWeekend
                        ? 'border-border/60 bg-bg-tertiary/50'
                        : 'border-border bg-bg-primary'
                      : 'border-border/30 bg-bg-secondary/40 opacity-45',
                    cell.isToday && 'border-accent ring-1 ring-accent',
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={cn(
                        'text-xs font-medium',
                        cell.isToday ? 'font-bold text-accent' : 'text-text-secondary',
                      )}
                    >
                      {cell.dayOfMonth}
                    </span>
                  </div>
                  <div className="mt-1 space-y-1">
                    {dayHolidays.map((h) => (
                      <div
                        key={h.id}
                        title={`${h.name}${h.region ? ` (${h.region})` : ''}`}
                        className={cn(
                          'truncate rounded px-1 py-0.5 text-[10px] font-medium',
                          h.isRegional
                            ? 'bg-warning/15 text-warning'
                            : 'bg-accent-muted text-accent',
                        )}
                      >
                        {h.name}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Holidays ({monthHolidays.length})</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2.5">
          {isLoading ? (
            <p className="text-xs text-text-muted">Loading holidays...</p>
          ) : monthHolidays.length === 0 ? (
            <p className="py-6 text-center text-xs text-text-muted">
              No holidays scheduled for {monthLabel}.
            </p>
          ) : (
            monthHolidays.map((holiday) => (
              <div
                key={holiday.id}
                className="flex items-start justify-between gap-2 rounded-md border border-border bg-bg-tertiary p-2.5 text-xs"
              >
                <div className="min-w-0 space-y-1">
                  <div className="font-semibold text-text-primary">{holiday.name}</div>
                  <div className="text-[11px] text-text-muted">{holiday.date}</div>
                  {holiday.isRegional && holiday.region ? (
                    <Badge variant="warning" className="gap-1 text-[10px]">
                      <Globe2 className="h-2.5 w-2.5" />
                      {holiday.region}
                    </Badge>
                  ) : (
                    <Badge variant="info" className="text-[10px]">
                      Company-wide
                    </Badge>
                  )}
                  {holiday.description ? (
                    <p className="text-[11px] text-text-secondary">{holiday.description}</p>
                  ) : null}
                </div>

                {canManageHr ? (
                  <button
                    type="button"
                    aria-label={`Delete ${holiday.name}`}
                    onClick={() => {
                      deleteHoliday.mutate(holiday.id);
                    }}
                    className="rounded p-1 text-text-muted hover:bg-danger/15 hover:text-danger"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Modal
        open={modalOpen}
        onClose={() => {
          resetForm();
          setModalOpen(false);
        }}
        title="Add holiday"
        size="sm"
      >
        <form
          onSubmit={(event) => {
            void handleSubmit(event);
          }}
          className="space-y-3"
        >
          <div>
            <label
              htmlFor="holiday-name-input"
              className="mb-1 block text-xs font-medium text-text-secondary"
            >
              Holiday name
            </label>
            <Input
              id="holiday-name-input"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
              }}
              placeholder="e.g. Founders Day"
              required
            />
          </div>

          <div>
            <label
              htmlFor="holiday-date-input"
              className="mb-1 block text-xs font-medium text-text-secondary"
            >
              Date
            </label>
            <Input
              id="holiday-date-input"
              type="date"
              value={date}
              onChange={(event) => {
                setDate(event.target.value);
              }}
              required
            />
          </div>

          <label className="flex cursor-pointer items-center gap-2 text-xs text-text-primary">
            <input
              type="checkbox"
              checked={isRegional}
              onChange={(event) => {
                setIsRegional(event.target.checked);
              }}
              className="rounded border-border"
            />
            <span>Regional holiday (optional for leave day deductions)</span>
          </label>

          {isRegional ? (
            <div>
              <label
                htmlFor="holiday-region-input"
                className="mb-1 block text-xs font-medium text-text-secondary"
              >
                Region
              </label>
              <Input
                id="holiday-region-input"
                value={region}
                onChange={(event) => {
                  setRegion(event.target.value);
                }}
                placeholder="e.g. US, IN, EU-DE"
                required
              />
            </div>
          ) : null}

          <div>
            <label
              htmlFor="holiday-desc-input"
              className="mb-1 block text-xs font-medium text-text-secondary"
            >
              Description (optional)
            </label>
            <Input
              id="holiday-desc-input"
              value={description}
              onChange={(event) => {
                setDescription(event.target.value);
              }}
              placeholder="Optional note for employees"
            />
          </div>

          {errorMessage ? (
            <p className="text-xs text-danger" role="alert">
              {errorMessage}
            </p>
          ) : null}

          <div className="flex justify-end gap-2 pt-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                resetForm();
                setModalOpen(false);
              }}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={createHoliday.isPending}>
              {createHoliday.isPending ? 'Saving...' : 'Save Holiday'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
