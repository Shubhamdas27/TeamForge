import { type InputHTMLAttributes } from 'react';
import { cn } from '@/utils';

export type InputSize = 'sm' | 'md';

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  inputSize?: InputSize;
}

const INPUT_SIZE_CLASSES: Record<InputSize, string> = {
  sm: 'h-8 px-2.5 text-xs',
  md: 'h-10 px-3 text-sm',
};

export function Input({ inputSize = 'md', className, ...props }: InputProps) {
  return (
    <input
      className={cn(
        'w-full rounded-md border border-border bg-neutral text-secondary placeholder:text-on-surface-muted transition-colors duration-150 focus:border-primary focus:outline-none disabled:cursor-not-allowed disabled:opacity-50',
        INPUT_SIZE_CLASSES[inputSize],
        className,
      )}
      {...props}
    />
  );
}
