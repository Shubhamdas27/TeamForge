'use client';

import { Check, ChevronDown } from 'lucide-react';
import type { ReactNode, Ref } from 'react';
import {
  Button as AriaButton,
  Label as AriaLabel,
  ListBox as AriaListBox,
  ListBoxItem as AriaListBoxItem,
  Popover as AriaPopover,
  Select as AriaSelect,
  SelectValue as AriaSelectValue,
} from 'react-aria-components';
import type {
  ListBoxItemProps as AriaListBoxItemProps,
  SelectProps as AriaSelectProps,
  SelectValueRenderProps as AriaSelectValueRenderProps,
} from 'react-aria-components';
import { cn } from '@/utils';

export type BoardSelectSize = 'sm' | 'md';

export interface BoardSelectProps<T extends object> extends Omit<AriaSelectProps<T>, 'children'> {
  label?: ReactNode;
  className?: string;
  triggerClassName?: string;
  popoverClassName?: string;
  size?: BoardSelectSize;
  children: ReactNode;
  items?: Iterable<T>;
  renderValue?: ReactNode | ((values: AriaSelectValueRenderProps<T>) => ReactNode);
  ref?: Ref<HTMLDivElement>;
}

export function BoardSelect<T extends object>({
  label,
  className,
  triggerClassName,
  popoverClassName,
  size = 'md',
  children,
  items,
  renderValue,
  ref,
  ...props
}: BoardSelectProps<T>) {
  return (
    <AriaSelect
      ref={ref}
      {...props}
      className={cn('inline-flex flex-col gap-1', className)}
    >
      {label ? (
        <AriaLabel className="text-xs font-semibold text-secondary">{label}</AriaLabel>
      ) : null}
      <AriaButton
        className={cn(
          'inline-flex w-full items-center justify-between gap-2 rounded-md border border-border bg-neutral text-secondary shadow-[0_1px_0_0_var(--shadow)] transition-colors hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50',
          size === 'sm' ? 'h-8 px-2.5 text-xs font-medium' : 'h-9 px-3 text-sm font-medium',
          triggerClassName,
        )}
      >
        <AriaSelectValue<T> className="truncate">
          {(values) => {
            if (typeof renderValue === 'function') {
              return renderValue(values);
            }
            if (renderValue !== undefined) {
              return renderValue;
            }
            return values.defaultChildren;
          }}
        </AriaSelectValue>
        <ChevronDown className="h-3.5 w-3.5 shrink-0 text-on-surface-muted" aria-hidden="true" />
      </AriaButton>

      <AriaPopover
        offset={6}
        className={cn(
          'z-50 min-w-[var(--trigger-width)] rounded-md border border-border bg-neutral p-1 shadow-md',
          popoverClassName,
        )}
      >
        <AriaListBox items={items} className="max-h-60 overflow-y-auto focus:outline-none">
          {children}
        </AriaListBox>
      </AriaPopover>
    </AriaSelect>
  );
}

export interface BoardSelectItemProps<T extends object> extends AriaListBoxItemProps<T> {
  ref?: Ref<HTMLDivElement>;
}

export function BoardSelectItem<T extends object>({
  className,
  children,
  ref,
  ...props
}: BoardSelectItemProps<T>) {
  return (
    <AriaListBoxItem
      ref={ref}
      {...props}
      className={(state) =>
        cn(
          'flex cursor-pointer items-center justify-between gap-2 rounded-sm px-2.5 py-1.5 text-sm text-secondary outline-none transition-colors',
          state.isFocused && 'bg-neutral-50',
          state.isSelected && 'bg-primary/8 font-medium text-primary',
          state.isDisabled && 'pointer-events-none opacity-45',
          typeof className === 'function' ? className(state) : className,
        )
      }
    >
      {(state) => (
        <>
          <span className="truncate">
            {typeof children === 'function' ? children(state) : children}
          </span>
          {state.isSelected ? (
            <Check className="h-3.5 w-3.5 shrink-0 text-primary" aria-hidden="true" />
          ) : null}
        </>
      )}
    </AriaListBoxItem>
  );
}
