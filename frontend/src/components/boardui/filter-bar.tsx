'use client';

import type { ReactNode } from 'react';
import { cn } from '@/utils';

export interface BoardFilterBarProps {
  title?: string;
  description?: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  className?: string;
}

export function BoardFilterBar({
  title,
  description,
  leading,
  trailing,
  className,
}: BoardFilterBarProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-3 rounded-md border border-border bg-neutral p-3 sm:flex-row sm:items-center sm:justify-between',
        className,
      )}
    >
      <div className="flex flex-wrap items-center gap-3">
        {title ? (
          <div>
            <h2 className="text-sm font-semibold text-secondary">{title}</h2>
            {description ? (
              <p className="text-xs text-on-surface-muted">{description}</p>
            ) : null}
          </div>
        ) : null}
        {leading}
      </div>
      {trailing ? <div className="flex flex-wrap items-center gap-2">{trailing}</div> : null}
    </div>
  );
}
