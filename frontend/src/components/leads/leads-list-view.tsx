import { ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  LEAD_SORT_FIELDS,
  type LeadDto,
  type LeadSortField,
  type PaginationMeta,
} from '../../shared';
import { cn } from '../../utils/cn';
import { Avatar, Badge, Button, Card, Skeleton } from '@/components/ui';
import { formatDealValue, getScoreBadgeVariant } from './leads-utils';

export interface LeadsListViewProps {
  leads: readonly LeadDto[];
  meta: PaginationMeta | undefined;
  isLoading: boolean;
  sortBy: LeadSortField;
  sortOrder: 'asc' | 'desc';
  onSort: (field: LeadSortField) => void;
  onPageChange: (page: number) => void;
  onSelectLead: (leadId: string) => void;
}

const SORTABLE_COLUMNS: ReadonlyArray<{ key: LeadSortField; label: string }> = [
  { key: LEAD_SORT_FIELDS.NAME, label: 'Lead' },
  { key: LEAD_SORT_FIELDS.ESTIMATED_VALUE, label: 'Value' },
  { key: LEAD_SORT_FIELDS.SCORE, label: 'Score' },
  { key: LEAD_SORT_FIELDS.UPDATED_AT, label: 'Updated' },
];

export function LeadsListView({
  leads,
  meta,
  isLoading,
  sortBy,
  sortOrder,
  onSort,
  onPageChange,
  onSelectLead,
}: LeadsListViewProps) {
  if (isLoading && leads.length === 0) {
    return <Skeleton className="h-72 w-full rounded-lg" />;
  }

  return (
    <Card className="overflow-hidden p-0">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="sticky top-0 border-b border-border bg-bg-secondary text-text-muted">
            <tr>
              <th className="px-4 py-3 font-medium">
                <button
                  type="button"
                  onClick={() => {
                    onSort(LEAD_SORT_FIELDS.NAME);
                  }}
                  className="inline-flex items-center gap-1 hover:text-text-primary"
                >
                  <span>Lead</span>
                  <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="px-4 py-3 font-medium">Company & Source</th>
              <th className="px-4 py-3 font-medium">Stage</th>
              <th className="px-4 py-3 font-medium">
                <button
                  type="button"
                  onClick={() => {
                    onSort(LEAD_SORT_FIELDS.ESTIMATED_VALUE);
                  }}
                  className="inline-flex items-center gap-1 hover:text-text-primary"
                >
                  <span>Value</span>
                  <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="px-4 py-3 font-medium">
                <button
                  type="button"
                  onClick={() => {
                    onSort(LEAD_SORT_FIELDS.SCORE);
                  }}
                  className="inline-flex items-center gap-1 hover:text-text-primary"
                >
                  <span>Score</span>
                  <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="px-4 py-3 font-medium">Assignee</th>
              <th className="px-4 py-3 font-medium">
                <button
                  type="button"
                  onClick={() => {
                    onSort(LEAD_SORT_FIELDS.UPDATED_AT);
                  }}
                  className="inline-flex items-center gap-1 hover:text-text-primary"
                >
                  <span>Updated</span>
                  <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/60">
            {leads.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-text-muted">
                  No leads match the current filters.
                </td>
              </tr>
            ) : (
              leads.map((lead, index) => (
                <tr
                  key={lead.id}
                  onClick={() => {
                    onSelectLead(lead.id);
                  }}
                  className={cn(
                    'cursor-pointer transition-colors hover:bg-bg-tertiary',
                    index % 2 === 1 && 'bg-bg-secondary/40',
                  )}
                >
                  <td className="px-4 py-3">
                    <div className="font-semibold text-text-primary">{lead.name}</div>
                    <div className="text-[11px] text-text-muted">{lead.email ?? 'No email'}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-text-primary">{lead.company ?? '—'}</div>
                    <div className="text-[11px] text-text-muted">{lead.source}</div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="info">{lead.stageName}</Badge>
                  </td>
                  <td className="px-4 py-3 font-medium text-text-primary">
                    {formatDealValue(lead.estimatedValue, lead.currency)}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant={getScoreBadgeVariant(lead.score)}>{lead.score}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    {lead.assignee ? (
                      <div className="flex items-center gap-1.5">
                        <Avatar name={lead.assignee.name} src={lead.assignee.avatarUrl} size="xs" />
                        <span className="text-text-secondary">{lead.assignee.name}</span>
                      </div>
                    ) : (
                      <span className="text-text-muted">Unassigned</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-text-muted">{lead.updatedAt.slice(0, 10)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {meta ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-2.5 text-xs text-text-muted">
          <span>
            Showing page {meta.page} of {meta.totalPages} ({meta.total} total leads) • Sorted by{' '}
            {SORTABLE_COLUMNS.find((c) => c.key === sortBy)?.label ?? sortBy} ({sortOrder})
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              variant="secondary"
              size="sm"
              disabled={meta.page <= 1}
              onClick={() => {
                onPageChange(meta.page - 1);
              }}
              aria-label="Previous page"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <Button
              variant="secondary"
              size="sm"
              disabled={meta.page >= meta.totalPages}
              onClick={() => {
                onPageChange(meta.page + 1);
              }}
              aria-label="Next page"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      ) : null}
    </Card>
  );
}
