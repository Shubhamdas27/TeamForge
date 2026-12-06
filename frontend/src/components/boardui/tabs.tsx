'use client';

import type { ReactNode, Ref } from 'react';
import {
  Tab as AriaTab,
  TabList as AriaTabList,
  TabPanel as AriaTabPanel,
  Tabs as AriaTabs,
} from 'react-aria-components';
import type {
  TabListProps as AriaTabListProps,
  TabPanelProps as AriaTabPanelProps,
  TabProps as AriaTabProps,
  TabsProps as AriaTabsProps,
} from 'react-aria-components';
import { cn } from '@/utils';

export interface BoardTabsProps extends AriaTabsProps {
  ref?: Ref<HTMLDivElement>;
}

export function BoardTabs({ className, ref, ...props }: BoardTabsProps) {
  return (
    <AriaTabs
      ref={ref}
      {...props}
      className={(state) =>
        cn(
          'flex w-full flex-col gap-4',
          state.orientation === 'vertical' && 'flex-row',
          typeof className === 'function' ? className(state) : className,
        )
      }
    />
  );
}

export interface BoardTabListProps<T extends object> extends AriaTabListProps<T> {
  ref?: Ref<HTMLDivElement>;
}

export function BoardTabList<T extends object>({
  className,
  ref,
  ...props
}: BoardTabListProps<T>) {
  return (
    <AriaTabList
      ref={ref}
      {...props}
      className={(state) =>
        cn(
          'flex items-center gap-4 border-b border-border overflow-x-auto',
          typeof className === 'function' ? className(state) : className,
        )
      }
    />
  );
}

export interface BoardTabProps extends Omit<AriaTabProps, 'children'> {
  children?: ReactNode;
  badgeCount?: number | string;
  ref?: Ref<HTMLDivElement>;
}

export function BoardTab({ children, badgeCount, className, ref, ...props }: BoardTabProps) {
  return (
    <AriaTab
      ref={ref}
      {...props}
      className={(state) =>
        cn(
          'relative inline-flex shrink-0 cursor-pointer items-center gap-2 border-b-2 border-transparent px-2.5 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-primary',
          state.isSelected
            ? 'border-primary font-semibold text-primary'
            : 'font-medium text-on-surface-muted hover:text-secondary',
          state.isDisabled && 'pointer-events-none opacity-45',
          typeof className === 'function' ? className(state) : className,
        )
      }
    >
      {children}
      {badgeCount !== undefined ? (
        <span className="rounded-sm bg-neutral-100 px-1.5 py-0.5 text-xs font-medium text-on-surface-muted in-data-[selected]:bg-primary/10 in-data-[selected]:text-primary">
          {badgeCount}
        </span>
      ) : null}
    </AriaTab>
  );
}

export interface BoardTabPanelProps extends AriaTabPanelProps {
  ref?: Ref<HTMLDivElement>;
}

export function BoardTabPanel({ className, ref, ...props }: BoardTabPanelProps) {
  return (
    <AriaTabPanel
      ref={ref}
      {...props}
      className={(state) =>
        cn(
          'focus-visible:outline-none',
          typeof className === 'function' ? className(state) : className,
        )
      }
    />
  );
}
