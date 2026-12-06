'use client';

import type { Ref } from 'react';
import {
  Cell,
  Column,
  Row,
  Table as AriaTable,
  TableBody,
  TableHeader,
} from 'react-aria-components';
import type { TableProps as AriaTableProps } from 'react-aria-components';
import { cn } from '@/utils';

export type BoardTableSize = 'sm' | 'md';

export interface BoardTableProps extends Omit<AriaTableProps, 'className'> {
  size?: BoardTableSize;
  className?: string;
  containerClassName?: string;
  ref?: Ref<HTMLTableElement>;
}

export function BoardTable({
  size = 'md',
  className,
  containerClassName,
  ref,
  ...props
}: BoardTableProps) {
  return (
    <div
      className={cn(
        'w-full overflow-x-auto rounded-md border border-border bg-neutral',
        containerClassName,
      )}
    >
      <AriaTable
        ref={ref}
        {...props}
        className={cn('bui-table', size === 'sm' && 'bui-table-sm', className)}
      />
    </div>
  );
}

export {
  TableHeader as BoardTableHeader,
  Column as BoardTableColumn,
  TableBody as BoardTableBody,
  Row as BoardTableRow,
  Cell as BoardTableCell,
};
