import { cn } from '@/utils';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg';

export interface AvatarProps {
  name: string;
  src?: string | null;
  size?: AvatarSize;
  online?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<AvatarSize, string> = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-10 w-10 text-sm',
  lg: 'h-16 w-16 text-lg',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) {
    return 'TF';
  }
  const first = parts[0]?.[0] ?? '';
  const second = parts.length > 1 ? (parts[1]?.[0] ?? '') : '';
  return `${first}${second}`.toUpperCase();
}

export function Avatar({ name, src, size = 'sm', online = false, className }: AvatarProps) {
  return (
    <div className={cn('relative inline-flex shrink-0 items-center justify-center', className)}>
      {src ? (
        <img src={src} alt={name} className={cn('rounded-full object-cover', SIZE_CLASSES[size])} />
      ) : (
        <div
          aria-label={name}
          className={cn(
            'flex items-center justify-center rounded-full bg-accent/20 font-semibold text-accent',
            SIZE_CLASSES[size],
          )}
        >
          {getInitials(name)}
        </div>
      )}
      {online && (
        <span
          aria-label="Online"
          className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full border-2 border-bg-primary bg-success"
        />
      )}
    </div>
  );
}
