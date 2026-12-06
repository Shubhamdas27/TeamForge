import { ArrowDown, ArrowUp, RotateCcw } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  DEFAULT_DASHBOARD_WIDGETS,
  type DashboardWidgetId,
  type DashboardWidgetPreferenceDto,
} from '../../shared';
import { Button, Modal } from '@/components/ui';

const METADATA_BY_ID = new Map(DEFAULT_DASHBOARD_WIDGETS.map((meta) => [meta.id, meta]));

export interface WidgetConfigModalProps {
  open: boolean;
  onClose: () => void;
  widgets: readonly DashboardWidgetPreferenceDto[];
  isSaving: boolean;
  onSave: (widgets: DashboardWidgetPreferenceDto[]) => Promise<void>;
}

export function WidgetConfigModal({
  open,
  onClose,
  widgets,
  isSaving,
  onSave,
}: WidgetConfigModalProps) {
  const [draft, setDraft] = useState<DashboardWidgetPreferenceDto[]>([]);

  useEffect(() => {
    if (open) {
      setDraft([...widgets].sort((a, b) => a.position - b.position));
    }
  }, [open, widgets]);

  const handleToggle = (id: DashboardWidgetId) => {
    setDraft((prev) =>
      prev.map((item) => (item.id === id ? { ...item, enabled: !item.enabled } : item)),
    );
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    setDraft((prev) => {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= prev.length) {
        return prev;
      }
      const next = [...prev];
      const current = next[index];
      const target = next[targetIndex];
      if (!current || !target) {
        return prev;
      }
      next[index] = target;
      next[targetIndex] = current;
      return next.map((item, pos) => ({ ...item, position: pos }));
    });
  };

  const handleResetDefaults = () => {
    setDraft(
      DEFAULT_DASHBOARD_WIDGETS.map((meta) => ({
        id: meta.id,
        enabled: meta.defaultEnabled,
        position: meta.defaultPosition,
      })),
    );
  };

  const enabledCount = draft.filter((w) => w.enabled).length;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Customize Dashboard Widgets"
      description="Toggle which widgets appear and reorder priority across your workspace."
      size="md"
    >
      <div className="space-y-3">
        <ul className="divide-y divide-border rounded-md border border-border bg-bg-secondary">
          {draft.map((item, index) => {
            const meta = METADATA_BY_ID.get(item.id);
            return (
              <li
                key={item.id}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
              >
                <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={item.enabled}
                    onChange={() => {
                      handleToggle(item.id);
                    }}
                    className="mt-0.5 h-4 w-4 rounded border-border accent-accent"
                  />
                  <div className="min-w-0">
                    <p className="font-medium text-text-primary">{meta?.label ?? item.id}</p>
                    <p className="truncate text-[11px] text-text-muted">{meta?.description}</p>
                  </div>
                </label>

                <div className="flex shrink-0 items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Move ${meta?.label ?? item.id} up`}
                    disabled={index === 0}
                    onClick={() => {
                      handleMove(index, -1);
                    }}
                    className="h-7 w-7 p-0"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Move ${meta?.label ?? item.id} down`}
                    disabled={index === draft.length - 1}
                    onClick={() => {
                      handleMove(index, 1);
                    }}
                    className="h-7 w-7 p-0"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
          <Button variant="ghost" size="sm" onClick={handleResetDefaults}>
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset defaults</span>
          </Button>

          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={isSaving || enabledCount === 0}
              onClick={() => {
                void onSave(draft.map((item, idx) => ({ ...item, position: idx }))).then(() => {
                  onClose();
                });
              }}
            >
              {isSaving ? 'Saving...' : 'Save Layout'}
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
