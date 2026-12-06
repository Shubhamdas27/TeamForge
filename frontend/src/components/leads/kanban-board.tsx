import { Plus } from 'lucide-react';
import { useState, type DragEvent } from 'react';
import { type LeadDto, type PipelineStageDto } from '../../shared';
import { cn } from '../../utils/cn';
import { Badge, Button, Skeleton } from '@/components/ui';
import { LeadCard } from './lead-card';
import { formatDealValue, getStageColorClasses } from './leads-utils';

export interface KanbanBoardProps {
  stages: readonly PipelineStageDto[];
  leads: readonly LeadDto[];
  isLoading: boolean;
  canWrite: boolean;
  onSelectLead: (leadId: string) => void;
  onMoveStage: (leadId: string, stageId: string) => void;
  onAddLead: (stageId: string) => void;
}

export function KanbanBoard({
  stages,
  leads,
  isLoading,
  canWrite,
  onSelectLead,
  onMoveStage,
  onAddLead,
}: KanbanBoardProps) {
  const [draggedLeadId, setDraggedLeadId] = useState<string | null>(null);
  const [dragOverStageId, setDragOverStageId] = useState<string | null>(null);

  if (isLoading && stages.length === 0) {
    return (
      <div className="flex gap-4 overflow-x-auto pb-4">
        {[1, 2, 3, 4].map((slot) => (
          <Skeleton key={slot} className="h-[460px] w-[280px] shrink-0 rounded-lg" />
        ))}
      </div>
    );
  }

  const orderedStages = [...stages].sort((a, b) => a.position - b.position);

  const handleDragStart = (event: DragEvent<HTMLDivElement>, leadId: string) => {
    setDraggedLeadId(leadId);
    event.dataTransfer.setData('text/plain', leadId);
    event.dataTransfer.effectAllowed = 'move';
  };

  const handleDrop = (event: DragEvent<HTMLElement>, targetStageId: string) => {
    event.preventDefault();
    const payloadLeadId = event.dataTransfer.getData('text/plain') || draggedLeadId;
    setDragOverStageId(null);
    setDraggedLeadId(null);
    if (!canWrite || !payloadLeadId) {
      return;
    }
    const lead = leads.find((item) => item.id === payloadLeadId);
    if (lead && lead.stageId !== targetStageId) {
      onMoveStage(payloadLeadId, targetStageId);
    }
  };

  return (
    <div className="flex min-h-0 flex-1 gap-4 overflow-x-auto pb-3" aria-label="Leads Kanban board">
      {orderedStages.map((stage) => {
        const stageLeads = leads
          .filter((lead) => lead.stageId === stage.id)
          .sort((a, b) => a.position - b.position);
        const totalStageValue = stageLeads.reduce((sum, item) => sum + item.estimatedValue, 0);
        const colors = getStageColorClasses(stage.color);
        const isDropHighlighted = dragOverStageId === stage.id;

        return (
          <section
            key={stage.id}
            aria-label={`${stage.name} stage column`}
            onDragOver={(event) => {
              if (!canWrite) {
                return;
              }
              event.preventDefault();
              event.dataTransfer.dropEffect = 'move';
              if (dragOverStageId !== stage.id) {
                setDragOverStageId(stage.id);
              }
            }}
            onDragLeave={() => {
              if (dragOverStageId === stage.id) {
                setDragOverStageId(null);
              }
            }}
            onDrop={(event) => {
              handleDrop(event, stage.id);
            }}
            className={cn(
              'flex h-full max-h-[calc(100vh-220px)] w-[280px] shrink-0 flex-col rounded-lg border border-border bg-bg-primary/60 transition-colors',
              isDropHighlighted && 'border-accent bg-accent/5',
            )}
          >
            <div className="flex items-center justify-between border-b border-border px-3 py-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <span className={cn('h-2.5 w-2.5 shrink-0 rounded-full', colors.dot)} />
                <h3 className="truncate text-xs font-semibold text-text-primary">{stage.name}</h3>
                <Badge variant="default">{stageLeads.length}</Badge>
              </div>
              <span className="shrink-0 text-[11px] font-medium text-text-muted">
                {formatDealValue(totalStageValue)}
              </span>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto p-2.5">
              {stageLeads.length === 0 ? (
                <div className="rounded-md border border-dashed border-border/80 px-3 py-6 text-center text-[11px] text-text-muted">
                  {isDropHighlighted ? 'Drop lead here' : 'No leads in this stage'}
                </div>
              ) : (
                stageLeads.map((lead) => (
                  <LeadCard
                    key={lead.id}
                    lead={lead}
                    stages={orderedStages}
                    canWrite={canWrite}
                    onSelect={onSelectLead}
                    onMoveStage={onMoveStage}
                    onDragStartLead={handleDragStart}
                  />
                ))
              )}
            </div>

            {canWrite ? (
              <div className="border-t border-border p-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    onAddLead(stage.id);
                  }}
                  className="w-full justify-start text-xs text-text-secondary"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Lead</span>
                </Button>
              </div>
            ) : null}
          </section>
        );
      })}
    </div>
  );
}
