'use client';

import type { ReactNode, Ref } from 'react';
import {
  ToggleButton as AriaToggleButton,
  ToggleButtonGroup as AriaToggleButtonGroup,
} from 'react-aria-components';
import type {
  ToggleButtonGroupProps as AriaToggleButtonGroupProps,
  ToggleButtonProps as AriaToggleButtonProps,
} from 'react-aria-components';
import { cn } from '@/utils';

export type SegmentedControlVariant = 'solid' | 'plain';

export interface SegmentedControlProps
  extends Omit<AriaToggleButtonGroupProps, 'selectionMode' | 'disallowEmptySelection'> {
  children?: ReactNode;
  variant?: SegmentedControlVariant;
  ref?: Ref<HTMLDivElement>;
}

export function SegmentedControl({
  className,
  children,
  variant = 'solid',
  ref,
  ...props
}: SegmentedControlProps) {
  return (
    <AriaToggleButtonGroup
      ref={ref}
      selectionMode="single"
      disallowEmptySelection
      {...props}
      className={(state) =>
        cn(
          'inline-flex items-center gap-1 rounded-md',
          variant === 'solid'
            ? 'border border-border bg-neutral-100 p-1'
            : 'bg-transparent p-0',
          typeof className === 'function' ? className(state) : className,
        )
      }
    >
      {children}
    </AriaToggleButtonGroup>
  );
}

export interface SegmentedControlItemProps extends AriaToggleButtonProps {
  ref?: Ref<HTMLButtonElement>;
}

export function SegmentedControlItem({
  className,
  ref,
  ...props
}: SegmentedControlItemProps) {
  return (
    <AriaToggleButton
      ref={ref}
      {...props}
      className={(state) =>
        cn(
          'inline-flex h-7 cursor-pointer items-center justify-center rounded-sm px-2.5 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary',
          state.isSelected
            ? 'bg-neutral font-semibold text-secondary shadow-[0_1px_0_0_var(--shadow)]'
            : 'font-medium text-on-surface-muted hover:text-secondary',
          state.isDisabled && 'pointer-events-none opacity-45',
          typeof className === 'function' ? className(state) : className,
        )
      }
    />
  );
}
