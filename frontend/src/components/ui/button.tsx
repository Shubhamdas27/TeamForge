import { type ButtonHTMLAttributes } from 'react';
import { cn } from '@/utils';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'link' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-primary-contrast shadow-[0_1px_0_0_var(--shadow)] hover:bg-accent-hover',
  secondary:
    'border border-border bg-neutral text-secondary shadow-[0_1px_0_0_var(--shadow)] hover:bg-neutral-50',
  ghost: 'bg-transparent text-on-surface-muted hover:bg-neutral-50 hover:text-secondary',
  link: 'bg-transparent text-primary underline-offset-4 hover:underline hover:text-accent-hover px-0 h-auto',
  danger: 'bg-error text-primary-contrast hover:bg-error/90',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-xs font-medium',
  md: 'h-9 px-3.5 text-sm font-medium',
  lg: 'h-12 px-5 text-base font-semibold',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-md transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-50',
        SIZE_CLASSES[size],
        VARIANT_CLASSES[variant],
        className,
      )}
      {...props}
    />
  );
}
