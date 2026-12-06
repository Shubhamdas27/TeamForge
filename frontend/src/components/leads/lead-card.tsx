import { ArrowRightLeft, Building2, Mail } from 'lucide-react';
import { type DragEvent } from 'react';
import { type LeadDto, type PipelineStageDto } from '../../shared';
import { cn } from '../../utils/cn';
import { Avatar, Badge, Select } from '@/components/ui';
import { formatDealValue, getScoreBadgeVariant, getStageColorClasses } from './leads-utils';

export interface LeadCardProps {
  lead: LeadDto;
  stages: readonly PipelineStageDto[];
  canWrite: boolean;
  onSelect: (leadId: string) => void;
  onMoveStage: (leadId: string, stageId: string) => void;
  onDragStartLead: (event: DragEvent<HTMLDivElement>, leadId: string) => void;
}

export function LeadCard({
  lead,
  stages,
  canWrite,
  onSelect,
  onMoveStage,
  onDragStartLead,
}: LeadCardProps) {
  const stageColors = getStageColorClasses(lead.stageColor);

  return (
    <div
      draggable={canWrite}
      onDragStart={(event) => {
        onDragStartLead(event, lead.id);
      }}
      onClick={() => {
        onSelect(lead.id);
      }}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onSelect(lead.id);
        }
      }}
      aria-label={`Open lead ${lead.name}`}
      className={cn(
        'group cursor-pointer rounded-lg border border-border bg-bg-secondary p-3 transition-colors duration-150 hover:bg-bg-tertiary',
        stageColors.borderLeft,
        canWrite && 'cursor-grab active:cursor-grabbing',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h4 className="truncate text-sm font-semibold text-text-primary">{lead.name}</h4>
          {lead.company ? (
            <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-text-secondary">
              <Building2 className="h-3 w-3 shrink-0 text-text-muted" />
              <span className="truncate">{lead.company}</span>
            </p>
          ) : null}
        </div>
        <Badge variant={getScoreBadgeVariant(lead.score)} title="Lead score">
          {lead.score} pts
        </Badge>
      </div>

      {lead.email ? (
        <p className="mt-2 flex items-center gap-1.5 truncate text-[11px] text-text-muted">
          <Mail className="h-3 w-3 shrink-0" />
          <span className="truncate">{lead.email}</span>
        </p>
      ) : null}

      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-text-primary">
          {formatDealValue(lead.estimatedValue, lead.currency)}
        </span>

        {lead.assignee ? (
          <div className="flex items-center gap-1.5">
            <Avatar name={lead.assignee.name} src={lead.assignee.avatarUrl} size="xs" />
            <span className="max-w-[90px] truncate text-[11px] text-text-secondary">
              {lead.assignee.name}
            </span>
          </div>
        ) : (
          <span className="text-[11px] text-text-muted">Unassigned</span>
        )}
      </div>

      {canWrite && stages.length > 1 ? (
        <div
          className="mt-2.5 flex items-center gap-1.5 border-t border-border/70 pt-2"
          onClick={(event) => {
            event.stopPropagation();
          }}
        >
          <ArrowRightLeft className="h-3 w-3 shrink-0 text-text-muted" />
          <Select
            selectSize="sm"
            aria-label={`Move ${lead.name} to stage`}
            value={lead.stageId}
            onChange={(event) => {
              const nextStageId = event.target.value;
              if (nextStageId && nextStageId !== lead.stageId) {
                onMoveStage(lead.id, nextStageId);
              }
            }}
            className="h-7 text-[11px]"
          >
            {stages.map((stage) => (
              <option key={stage.id} value={stage.id}>
                {stage.name}
              </option>
            ))}
          </Select>
        </div>
      ) : null}
    </div>
  );
}
