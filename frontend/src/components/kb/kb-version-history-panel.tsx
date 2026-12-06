import { History, RotateCcw, X } from 'lucide-react';
import { useState } from 'react';
import { type PageVersionDto } from '../../shared';
import { usePageVersionDiffQuery, useRestorePageVersionMutation } from '../../hooks/use-kb';
import { cn } from '../../utils/cn';
import { Badge, Button, Skeleton } from '@/components/ui';

export interface KbVersionHistoryPanelProps {
  open: boolean;
  onClose: () => void;
  pageId: string;
  versions: readonly PageVersionDto[];
  canWrite: boolean;
}

export function KbVersionHistoryPanel({
  open,
  onClose,
  pageId,
  versions,
  canWrite,
}: KbVersionHistoryPanelProps) {
  const [selectedVersionId, setSelectedVersionId] = useState<string | null>(
    versions[0]?.id ?? null,
  );
  const activeVersionId =
    selectedVersionId && versions.some((v) => v.id === selectedVersionId)
      ? selectedVersionId
      : (versions[0]?.id ?? null);

  const { data: diff, isLoading: isDiffLoading } = usePageVersionDiffQuery(
    open ? pageId : null,
    open ? activeVersionId : null,
  );
  const restoreVersion = useRestorePageVersionMutation();

  if (!open) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-black/40"
      role="dialog"
      aria-modal="true"
      aria-label="Version history and diff"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <aside className="flex h-full w-full max-w-2xl flex-col border-l border-border bg-bg-secondary shadow-2xl">
        <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-accent" />
            <h2 className="text-sm font-semibold text-text-primary">
              Version History &amp; Diff ({versions.length})
            </h2>
          </div>
          <Button variant="ghost" size="sm" aria-label="Close history" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </div>

        <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-3">
          <div className="overflow-y-auto border-b border-border p-3 md:border-r md:border-b-0">
            <ul className="space-y-1.5">
              {versions.map((ver) => {
                const selected = ver.id === activeVersionId;
                return (
                  <li key={ver.id}>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedVersionId(ver.id);
                      }}
                      className={cn(
                        'w-full rounded-md border px-3 py-2 text-left text-xs transition-colors',
                        selected
                          ? 'border-accent bg-accent-muted text-text-primary'
                          : 'border-border bg-bg-tertiary text-text-secondary hover:text-text-primary',
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">v{ver.versionNumber}</span>
                        <span className="text-[10px] text-text-muted">
                          {new Date(ver.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      {ver.changeSummary ? (
                        <p className="mt-1 truncate text-[11px]">{ver.changeSummary}</p>
                      ) : null}
                      {ver.createdBy ? (
                        <p className="mt-0.5 truncate text-[10px] text-text-muted">
                          {ver.createdBy.name}
                        </p>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="flex flex-col overflow-y-auto p-4 md:col-span-2">
            {isDiffLoading || !diff ? (
              <Skeleton className="h-48 w-full" />
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    <Badge variant="info">v{diff.toVersion.versionNumber}</Badge>
                    <span className="text-text-muted">
                      compared to{' '}
                      {diff.fromVersion ? `v${diff.fromVersion.versionNumber}` : 'initial empty'}
                    </span>
                  </div>
                  {canWrite && activeVersionId ? (
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={restoreVersion.isPending}
                      onClick={() => {
                        void restoreVersion
                          .mutateAsync({ pageId, versionId: activeVersionId })
                          .then(() => {
                            onClose();
                          });
                      }}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Restore v{diff.toVersion.versionNumber}</span>
                    </Button>
                  ) : null}
                </div>

                {diff.titleChanged ? (
                  <p className="rounded border border-info/30 bg-info/10 px-2.5 py-1.5 text-xs text-info">
                    Title updated from &ldquo;{diff.fromVersion?.title}&rdquo; to &ldquo;
                    {diff.toVersion.title}&rdquo;
                  </p>
                ) : null}

                <div className="overflow-x-auto rounded-md border border-border bg-bg-primary font-mono text-xs">
                  {diff.lines.map((line, idx) => (
                    <div
                      key={idx}
                      className={cn(
                        'flex gap-3 px-3 py-0.5',
                        line.type === 'added' && 'bg-success/15 text-success',
                        line.type === 'removed' && 'bg-danger/15 text-danger',
                        line.type === 'unchanged' && 'text-text-secondary',
                      )}
                    >
                      <span className="w-4 shrink-0 select-none">
                        {line.type === 'added' ? '+' : line.type === 'removed' ? '-' : ' '}
                      </span>
                      <span className="whitespace-pre-wrap break-all">{line.text || ' '}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
