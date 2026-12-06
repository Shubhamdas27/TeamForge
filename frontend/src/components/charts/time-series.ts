export interface ParsedChartDatum extends Record<string, unknown> {
  date: Date;
  label: string;
}

/**
 * Normalizes typed DTO arrays into Record<string, unknown>[] expected by Bklit chart primitives
 * without widening strict DTO contracts or using unsafe type assertions.
 */
export function toChartRecords(
  items: readonly object[],
): Array<Record<string, unknown>> {
  return items.map((item) => Object.fromEntries(Object.entries(item)));
}

/**
 * Converts backend date strings ("YYYY-MM-DD" or "MM-DD") into valid Date instances
 * suitable for Bklit scaleTime visualizations, padding single-point arrays cleanly.
 */
export function parseChartDate(rawDate: string): Date {
  const trimmed = rawDate.trim();
  const fullIso = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (fullIso) {
    const year = Number(fullIso[1]);
    const month = Number(fullIso[2]) - 1;
    const day = Number(fullIso[3]);
    return new Date(year, month, day);
  }

  const shortMd = /^(\d{2})-(\d{2})$/.exec(trimmed);
  if (shortMd) {
    const year = new Date().getFullYear();
    const month = Number(shortMd[1]) - 1;
    const day = Number(shortMd[2]);
    return new Date(year, month, day);
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

export function toChartTimeSeries(
  items: readonly { date: string }[],
): Array<Record<string, unknown>> {
  if (items.length === 0) {
    return [];
  }

  const normalized: Array<Record<string, unknown>> = items.map((item) => {
    const { date, ...rest } = item;
    return {
      ...rest,
      date: parseChartDate(date),
      label: date,
    };
  });

  if (normalized.length === 1) {
    const only = normalized[0];
    if (only && only.date instanceof Date) {
      const priorDay = new Date(only.date.getTime() - 86_400_000);
      return [{ ...only, date: priorDay }, only];
    }
  }

  return normalized;
}
