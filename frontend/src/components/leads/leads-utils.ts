import type { BadgeVariant } from '@/components/ui';
import { LEAD_STAGE_COLORS, type LeadStageColor } from '../../shared';

export interface StageColorClasses {
  borderLeft: string;
  dot: string;
  bar: string;
  headerTint: string;
}

const DEFAULT_STAGE_COLOR_CLASSES: StageColorClasses = {
  borderLeft: 'border-l-4 border-l-accent',
  dot: 'bg-accent',
  bar: 'bg-accent',
  headerTint: 'bg-accent/10 text-accent',
};

const STAGE_COLOR_CLASS_MAP: Record<LeadStageColor, StageColorClasses> = {
  [LEAD_STAGE_COLORS.INDIGO]: DEFAULT_STAGE_COLOR_CLASSES,
  [LEAD_STAGE_COLORS.BLUE]: {
    borderLeft: 'border-l-4 border-l-info',
    dot: 'bg-info',
    bar: 'bg-info',
    headerTint: 'bg-info/10 text-info',
  },
  [LEAD_STAGE_COLORS.AMBER]: {
    borderLeft: 'border-l-4 border-l-warning',
    dot: 'bg-warning',
    bar: 'bg-warning',
    headerTint: 'bg-warning/10 text-warning',
  },
  [LEAD_STAGE_COLORS.VIOLET]: {
    borderLeft: 'border-l-4 border-l-accent-hover',
    dot: 'bg-accent-hover',
    bar: 'bg-accent-hover',
    headerTint: 'bg-accent/15 text-accent-hover',
  },
  [LEAD_STAGE_COLORS.EMERALD]: {
    borderLeft: 'border-l-4 border-l-success',
    dot: 'bg-success',
    bar: 'bg-success',
    headerTint: 'bg-success/10 text-success',
  },
  [LEAD_STAGE_COLORS.ROSE]: {
    borderLeft: 'border-l-4 border-l-danger',
    dot: 'bg-danger',
    bar: 'bg-danger',
    headerTint: 'bg-danger/10 text-danger',
  },
  [LEAD_STAGE_COLORS.SLATE]: {
    borderLeft: 'border-l-4 border-l-text-muted',
    dot: 'bg-text-muted',
    bar: 'bg-text-muted',
    headerTint: 'bg-bg-tertiary text-text-secondary',
  },
};

export function getStageColorClasses(color: LeadStageColor): StageColorClasses {
  return STAGE_COLOR_CLASS_MAP[color];
}

export function getScoreBadgeVariant(score: number): BadgeVariant {
  if (score >= 60) {
    return 'success';
  }
  if (score >= 30) {
    return 'warning';
  }
  return 'default';
}

export function formatDealValue(amount: number, currency = 'USD'): string {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency.toUpperCase(),
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency.toUpperCase()} ${Math.round(amount)}`;
  }
}

export function formatStageDwellHours(hours: number): string {
  if (!Number.isFinite(hours) || hours <= 0) {
    return '0h';
  }
  if (hours < 1) {
    return '< 1h';
  }
  if (hours < 24) {
    return `${Math.round(hours)}h`;
  }
  const days = Math.floor(hours / 24);
  const remHours = Math.round(hours % 24);
  return remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
}

export interface ParsedCsvData {
  headers: string[];
  rows: string[][];
}

export function parseCsvText(input: string): ParsedCsvData {
  const normalized = input.replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  if (!normalized) {
    return { headers: [], rows: [] };
  }

  const parsedRows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < normalized.length; i += 1) {
    const char = normalized[i] ?? '';
    const nextChar = normalized[i + 1] ?? '';

    if (inQuotes) {
      if (char === '"' && nextChar === '"') {
        currentCell += '"';
        i += 1;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        currentCell += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      currentRow.push(currentCell.trim());
      currentCell = '';
    } else if (char === '\n') {
      currentRow.push(currentCell.trim());
      if (currentRow.some((cell) => cell.length > 0)) {
        parsedRows.push(currentRow);
      }
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += char;
    }
  }

  currentRow.push(currentCell.trim());
  if (currentRow.some((cell) => cell.length > 0)) {
    parsedRows.push(currentRow);
  }

  const headers = parsedRows[0] ?? [];
  const rows = parsedRows.slice(1);
  return { headers, rows };
}

export type CsvTargetField =
  | 'skip'
  | 'name'
  | 'email'
  | 'phone'
  | 'company'
  | 'title'
  | 'estimatedValue'
  | 'source'
  | 'stageName'
  | 'notes'
  | `custom:${string}`;

export function autoMapCsvHeader(header: string): CsvTargetField {
  const h = header
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
  if (h === 'name' || h === 'fullname' || h === 'leadname' || h === 'contact') {
    return 'name';
  }
  if (h === 'email' || h === 'workemail' || h === 'emailaddress') {
    return 'email';
  }
  if (h === 'phone' || h === 'phonenumber' || h === 'mobile') {
    return 'phone';
  }
  if (h === 'company' || h === 'organization' || h === 'account') {
    return 'company';
  }
  if (h === 'title' || h === 'jobtitle' || h === 'role') {
    return 'title';
  }
  if (h === 'value' || h === 'estimatedvalue' || h === 'dealvalue' || h === 'amount') {
    return 'estimatedValue';
  }
  if (h === 'source' || h === 'leadsource') {
    return 'source';
  }
  if (h === 'stage' || h === 'stagename' || h === 'status') {
    return 'stageName';
  }
  if (h === 'notes' || h === 'note' || h === 'description') {
    return 'notes';
  }
  return 'skip';
}
