import type { BadgeVariant } from '@/components/ui';
import type { HolidayDto, LeaveRequestStatus } from '../../shared';
import { ATTENDANCE_STATUSES, LEAVE_REQUEST_STATUSES, type AttendanceStatus } from '../../shared';

export interface CalendarCell {
  isoDate: string;
  dayOfMonth: number;
  inMonth: boolean;
  isWeekend: boolean;
  isToday: boolean;
}

export function formatMinutesToHours(totalMinutes: number): string {
  const safe = Math.max(0, Math.round(totalMinutes));
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  if (hours === 0) {
    return `${mins}m`;
  }
  return mins === 0 ? `${hours}h` : `${hours}h ${mins}m`;
}

export function formatLeaveDaysLabel(days: number): string {
  return `${days} ${days === 1 ? 'day' : 'days'}`;
}

export function getLeaveStatusBadgeVariant(status: LeaveRequestStatus): BadgeVariant {
  switch (status) {
    case LEAVE_REQUEST_STATUSES.APPROVED:
      return 'success';
    case LEAVE_REQUEST_STATUSES.PENDING:
      return 'warning';
    case LEAVE_REQUEST_STATUSES.REJECTED:
      return 'danger';
    case LEAVE_REQUEST_STATUSES.CANCELLED:
      return 'default';
  }
}

export function getAttendanceStatusBadgeVariant(status: AttendanceStatus): BadgeVariant {
  switch (status) {
    case ATTENDANCE_STATUSES.PRESENT:
      return 'success';
    case ATTENDANCE_STATUSES.HALF_DAY:
    case ATTENDANCE_STATUSES.LATE:
      return 'warning';
    case ATTENDANCE_STATUSES.ABSENT:
      return 'danger';
  }
}

export function formatTimeShort(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date);
}

export function countPreviewWorkingDays(
  startDateIso: string,
  endDateIso: string,
  holidays: readonly HolidayDto[],
  isHalfDay: boolean,
): number {
  if (!startDateIso || !endDateIso || endDateIso < startDateIso) {
    return 0;
  }
  const holidayDates = new Set(holidays.filter((h) => !h.isRegional).map((h) => h.date));

  const parse = (iso: string) => {
    const [y = 2000, m = 1, d = 1] = iso.split('-').map(Number);
    return Date.UTC(y, m - 1, d);
  };

  const startMs = parse(startDateIso);
  const endMs = parse(endDateIso);
  let count = 0;

  for (let ms = startMs; ms <= endMs; ms += 86_400_000) {
    const dow = new Date(ms).getUTCDay();
    if (dow === 0 || dow === 6) {
      continue;
    }
    const iso = new Date(ms).toISOString().slice(0, 10);
    if (!holidayDates.has(iso)) {
      count += 1;
    }
  }

  if (isHalfDay) {
    return startDateIso === endDateIso && count > 0 ? 0.5 : 0;
  }

  return count;
}

export function buildMonthCalendarGrid(year: number, monthIndex0: number): CalendarCell[] {
  const todayIso = new Date().toISOString().slice(0, 10);
  const firstDayUtc = new Date(Date.UTC(year, monthIndex0, 1));
  const startOffset = firstDayUtc.getUTCDay();
  const gridStartMs = firstDayUtc.getTime() - startOffset * 86_400_000;

  const cells: CalendarCell[] = [];
  for (let i = 0; i < 42; i += 1) {
    const dt = new Date(gridStartMs + i * 86_400_000);
    const isoDate = dt.toISOString().slice(0, 10);
    const dow = dt.getUTCDay();
    cells.push({
      isoDate,
      dayOfMonth: dt.getUTCDate(),
      inMonth: dt.getUTCMonth() === monthIndex0 && dt.getUTCFullYear() === year,
      isWeekend: dow === 0 || dow === 6,
      isToday: isoDate === todayIso,
    });
  }

  return cells;
}
