import { type SelectHTMLAttributes } from 'react';
import { cn } from '@/utils';

export type SelectSize = 'sm' | 'md';

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  selectSize?: SelectSize;
}

const SELECT_SIZE_CLASSES: Record<SelectSize, string> = {
  sm: 'h-8 px-2.5 text-xs',
  md: 'h-9 px-3 text-sm',
};

export function Select({ selectSize = 'md', className, children, ...props }: SelectProps) {
  return (
    <select
      className={cn(
        'w-full rounded-md border border-border bg-neutral text-secondary transition-colors duration-150 focus:border-primary focus:outline-none disabled:cursor-not-allowed disabled:opacity-50',
        SELECT_SIZE_CLASSES[selectSize],
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}
