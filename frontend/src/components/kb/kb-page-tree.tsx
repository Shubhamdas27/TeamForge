import { ChevronDown, ChevronRight, FileText, Globe, Plus, Users } from 'lucide-react';
import { useState } from 'react';
import { PAGE_STATUSES, type PageTreeNodeDto, type TeamSummaryDto } from '../../shared';
import { cn } from '../../utils/cn';
import { Button, Select, Skeleton } from '@/components/ui';

export interface KbPageTreeProps {
  nodes: readonly PageTreeNodeDto[];
  teams: readonly TeamSummaryDto[];
  isLoading: boolean;
  selectedPageId: string | null;
  filterTeamId: string;
  onFilterTeamChange: (teamId: string) => void;
  onSelectPage: (pageId: string) => void;
  onCreatePage: (parentId: string | null) => void;
  canWrite: boolean;
}

interface BranchProps {
  node: PageTreeNodeDto;
  selectedPageId: string | null;
  collapsedIds: ReadonlySet<string>;
  onToggleCollapse: (id: string) => void;
  onSelectPage: (pageId: string) => void;
  onCreatePage: (parentId: string | null) => void;
  canWrite: boolean;
}

function PageTreeBranch({
  node,
  selectedPageId,
  collapsedIds,
  onToggleCollapse,
  onSelectPage,
  onCreatePage,
  canWrite,
}: BranchProps) {
  const hasChildren = node.children.length > 0;
  const isExpanded = !collapsedIds.has(node.id);
  const isActive = selectedPageId === node.id;

  return (
    <li>
      <div
        className={cn(
          'group flex items-center justify-between gap-1 rounded-md px-1.5 py-1 text-xs transition-colors',
          isActive
            ? 'bg-accent-muted font-medium text-text-primary'
            : 'text-text-secondary hover:bg-bg-tertiary hover:text-text-primary',
        )}
      >
        <div className="flex min-w-0 flex-1 items-center gap-1">
          {hasChildren ? (
            <button
              type="button"
              onClick={() => {
                onToggleCollapse(node.id);
              }}
              aria-label={isExpanded ? `Collapse ${node.title}` : `Expand ${node.title}`}
              className="flex h-4 w-4 shrink-0 items-center justify-center rounded text-text-muted hover:text-text-primary"
            >
              {isExpanded ? (
                <ChevronDown className="h-3 w-3" />
              ) : (
                <ChevronRight className="h-3 w-3" />
              )}
            </button>
          ) : (
            <FileText className="h-3.5 w-3.5 shrink-0 text-text-muted" />
          )}

          <button
            type="button"
            onClick={() => {
              onSelectPage(node.id);
            }}
            className="flex min-w-0 flex-1 items-center gap-1.5 truncate text-left"
          >
            {node.icon ? <span>{node.icon}</span> : null}
            <span className="truncate">{node.title}</span>
          </button>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {node.status !== PAGE_STATUSES.PUBLISHED ? (
            <span
              title={node.status}
              className={cn(
                'h-2 w-2 rounded-full',
                node.status === PAGE_STATUSES.IN_REVIEW ? 'bg-warning' : 'bg-text-muted',
              )}
            />
          ) : null}
          {canWrite ? (
            <button
              type="button"
              aria-label={`Add child page under ${node.title}`}
              onClick={() => {
                onCreatePage(node.id);
              }}
              className="hidden rounded p-0.5 text-text-muted hover:bg-bg-elevated hover:text-text-primary group-hover:inline-flex"
            >
              <Plus className="h-3 w-3" />
            </button>
          ) : null}
        </div>
      </div>

      {hasChildren && isExpanded ? (
        <ul className="ml-3 space-y-0.5 border-l border-border pl-2">
          {node.children.map((child) => (
            <PageTreeBranch
              key={child.id}
              node={child}
              selectedPageId={selectedPageId}
              collapsedIds={collapsedIds}
              onToggleCollapse={onToggleCollapse}
              onSelectPage={onSelectPage}
              onCreatePage={onCreatePage}
              canWrite={canWrite}
            />
          ))}
        </ul>
      ) : null}
    </li>
  );
}

export function KbPageTree({
  nodes,
  teams,
  isLoading,
  selectedPageId,
  filterTeamId,
  onFilterTeamChange,
  onSelectPage,
  onCreatePage,
  canWrite,
}: KbPageTreeProps) {
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set());

  const handleToggle = (id: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const workspaceNodes = nodes.filter((node) => !node.teamId);
  const teamNodes = nodes.filter((node) => Boolean(node.teamId));

  return (
    <aside
      aria-label="Knowledge base page tree"
      className="flex w-full shrink-0 flex-col gap-3 rounded-lg border border-border bg-bg-secondary p-3 lg:w-64"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xs font-semibold tracking-wider text-text-muted uppercase">Pages</h2>
        {canWrite ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              onCreatePage(null);
            }}
            aria-label="New root page"
            className="h-7 px-2 text-xs"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>New</span>
          </Button>
        ) : null}
      </div>

      <Select
        selectSize="sm"
        aria-label="Filter pages by team scope"
        value={filterTeamId}
        onChange={(e) => {
          onFilterTeamChange(e.target.value);
        }}
      >
        <option value="">All Accessible Scopes</option>
        {teams.map((t) => (
          <option key={t.id} value={t.id}>
            Team: {t.name}
          </option>
        ))}
      </Select>

      {isLoading && nodes.length === 0 ? (
        <div className="space-y-2">
          <Skeleton className="h-6 w-full" />
          <Skeleton className="h-6 w-5/6" />
          <Skeleton className="h-6 w-4/5" />
        </div>
      ) : nodes.length === 0 ? (
        <p className="py-6 text-center text-xs text-text-muted">No wiki pages yet.</p>
      ) : (
        <div className="space-y-4">
          {workspaceNodes.length > 0 ? (
            <div>
              <div className="mb-1 flex items-center gap-1.5 px-1 text-[11px] font-semibold text-text-muted">
                <Globe className="h-3 w-3" />
                <span>Workspace Wiki</span>
              </div>
              <ul className="space-y-0.5">
                {workspaceNodes.map((node) => (
                  <PageTreeBranch
                    key={node.id}
                    node={node}
                    selectedPageId={selectedPageId}
                    collapsedIds={collapsedIds}
                    onToggleCollapse={handleToggle}
                    onSelectPage={onSelectPage}
                    onCreatePage={onCreatePage}
                    canWrite={canWrite}
                  />
                ))}
              </ul>
            </div>
          ) : null}

          {teamNodes.length > 0 ? (
            <div>
              <div className="mb-1 flex items-center gap-1.5 px-1 text-[11px] font-semibold text-text-muted">
                <Users className="h-3 w-3" />
                <span>Team Docs</span>
              </div>
              <ul className="space-y-0.5">
                {teamNodes.map((node) => (
                  <PageTreeBranch
                    key={node.id}
                    node={node}
                    selectedPageId={selectedPageId}
                    collapsedIds={collapsedIds}
                    onToggleCollapse={handleToggle}
                    onSelectPage={onSelectPage}
                    onCreatePage={onCreatePage}
                    canWrite={canWrite}
                  />
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      )}
    </aside>
  );
}
