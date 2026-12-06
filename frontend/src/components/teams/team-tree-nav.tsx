import { ChevronDown, ChevronRight, FolderTree, Users } from 'lucide-react';
import { type TeamTreeNodeDto } from '@/shared';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '@/utils';
import { Badge } from '@/components/ui';

export interface TeamTreeNavProps {
  nodes: readonly TeamTreeNodeDto[];
  activeTeamId?: string;
  compact?: boolean;
  defaultExpandAll?: boolean;
  onSelectTeam?: (teamId: string) => void;
}

interface TreeBranchProps {
  node: TeamTreeNodeDto;
  activeTeamId?: string;
  compact: boolean;
  collapsedIds: ReadonlySet<string>;
  onToggle: (id: string) => void;
  onSelectTeam?: (teamId: string) => void;
}

function TeamTreeBranch({
  node,
  activeTeamId,
  compact,
  collapsedIds,
  onToggle,
  onSelectTeam,
}: TreeBranchProps) {
  const hasChildren = node.children.length > 0;
  const isExpanded = !collapsedIds.has(node.id);
  const isActive = activeTeamId === node.id;

  return (
    <li>
      <div
        className={cn(
          'flex items-center justify-between gap-1 rounded-md px-1.5 py-1 text-sm transition-colors',
          isActive
            ? 'bg-bg-tertiary text-accent font-medium'
            : 'text-text-secondary hover:bg-bg-tertiary hover:text-text-primary',
        )}
      >
        <div className="flex min-w-0 flex-1 items-center gap-1">
          {hasChildren ? (
            <button
              type="button"
              onClick={() => {
                onToggle(node.id);
              }}
              aria-label={isExpanded ? `Collapse ${node.name}` : `Expand ${node.name}`}
              aria-expanded={isExpanded}
              className="flex h-5 w-5 shrink-0 items-center justify-center rounded text-text-muted hover:text-text-primary"
            >
              {isExpanded ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
            </button>
          ) : (
            <span className="flex h-5 w-5 shrink-0 items-center justify-center text-text-muted">
              <FolderTree className="h-3.5 w-3.5" />
            </span>
          )}

          <Link
            to={`/teams/${node.id}`}
            onClick={() => {
              onSelectTeam?.(node.id);
            }}
            className={cn('truncate', compact ? 'text-xs' : 'text-sm')}
          >
            {node.name}
          </Link>
        </div>

        <Badge variant="default" className="shrink-0 text-[10px]">
          <Users className="mr-1 h-2.5 w-2.5" />
          {node.memberCount}
        </Badge>
      </div>

      {hasChildren && isExpanded && (
        <ul className="ml-3 space-y-0.5 border-l border-border pl-2">
          {node.children.map((child) => (
            <TeamTreeBranch
              key={child.id}
              node={child}
              activeTeamId={activeTeamId}
              compact={compact}
              collapsedIds={collapsedIds}
              onToggle={onToggle}
              onSelectTeam={onSelectTeam}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

export function TeamTreeNav({
  nodes,
  activeTeamId,
  compact = false,
  onSelectTeam,
}: TeamTreeNavProps) {
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set());

  const handleToggle = (teamId: string): void => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(teamId)) {
        next.delete(teamId);
      } else {
        next.add(teamId);
      }
      return next;
    });
  };

  return (
    <ul className="space-y-0.5" role="tree" aria-label="Team hierarchy">
      {nodes.map((node) => (
        <TeamTreeBranch
          key={node.id}
          node={node}
          activeTeamId={activeTeamId}
          compact={compact}
          collapsedIds={collapsedIds}
          onToggle={handleToggle}
          onSelectTeam={onSelectTeam}
        />
      ))}
    </ul>
  );
}
