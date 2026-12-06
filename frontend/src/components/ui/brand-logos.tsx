import { APP_CONFIG } from '@/constants';
import { cn } from '@/utils';

export type BrandMarkVariant = 'color' | 'badge' | 'inverse' | 'mono';
export type BrandMarkSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export interface TeamForgeMarkProps {
  variant?: BrandMarkVariant;
  size?: BrandMarkSize;
  className?: string;
  decorative?: boolean;
}

export interface TeamForgeLogoProps {
  variant?: BrandMarkVariant;
  size?: 'sm' | 'md' | 'lg';
  tagline?: string;
  className?: string;
}

const MARK_SIZE_CLASSES: Record<BrandMarkSize, string> = {
  xs: 'h-4 w-4',
  sm: 'h-5 w-5',
  md: 'h-7 w-7',
  lg: 'h-8 w-8',
  xl: 'h-11 w-11',
};

const WORDMARK_SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'text-[16px]',
  md: 'text-[18px]',
  lg: 'text-[22px]',
};

interface PaletteSpec {
  primaryFill: string;
  secondaryFill: string;
  sparkFill: string;
}

const NAKED_PALETTES: Record<Exclude<BrandMarkVariant, 'badge'>, PaletteSpec> = {
  color: {
    primaryFill: '#1875EE',
    secondaryFill: '#1C2024',
    sparkFill: '#7E5BDC',
  },
  inverse: {
    primaryFill: '#60A5FA',
    secondaryFill: '#FFFFFF',
    sparkFill: '#A78BFA',
  },
  mono: {
    primaryFill: 'currentColor',
    secondaryFill: 'currentColor',
    sparkFill: 'currentColor',
  },
};

/**
 * TeamForge geometric emblem ("Forged TF Keystone + Diamond Spark"):
 * - Top anvil cantilever + central pillar forms the shared `T`/`F` backbone.
 * - Parallel 34deg chamfered wing & 45deg diamond spark symbolize 5 suites forged into one core.
 */
export function TeamForgeMark({
  variant = 'color',
  size = 'md',
  className,
  decorative = false,
}: TeamForgeMarkProps) {
  const sizeClass = MARK_SIZE_CLASSES[size];
  const a11yProps = decorative
    ? { 'aria-hidden': true as const }
    : { role: 'img' as const, 'aria-label': `${APP_CONFIG.APP_NAME} logo` };

  if (variant === 'badge') {
    return (
      <svg
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn(sizeClass, 'shrink-0', className)}
        {...a11yProps}
      >
        <rect width="32" height="32" rx="8" fill="#1875EE" />
        <path
          d="M6.5 8.5C6.5 7.4 7.4 6.5 8.5 6.5H25.5L22.2 11.7H16.8V23.8C16.8 24.7 16.1 25.5 15.1 25.5H12.5C11.6 25.5 10.8 24.7 10.8 23.8V11.7H8.5C7.4 11.7 6.5 10.8 6.5 9.7V8.5Z"
          fill="#FFFFFF"
        />
        <path d="M18.8 13.8H24.8L22.0 18.2H18.8V13.8Z" fill="#DBEAFE" />
        <rect
          x="19.1"
          y="20.4"
          width="4.6"
          height="4.6"
          rx="1.15"
          transform="rotate(45 21.4 22.7)"
          fill="#FFFFFF"
        />
      </svg>
    );
  }

  const palette = NAKED_PALETTES[variant];

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={cn(sizeClass, 'shrink-0', className)}
      {...a11yProps}
    >
      <path
        d="M4.5 7C4.5 5.62 5.62 4.5 7 4.5H27.5L23.5 10.8H16.8V25.2C16.8 26.3 15.9 27.2 14.8 27.2H11.8C10.7 27.2 9.8 26.3 9.8 25.2V10.8H7C5.62 10.8 4.5 9.68 4.5 8.3V7Z"
        fill={palette.primaryFill}
      />
      <path
        d="M18.8 13.2H26.0L22.6 18.6H18.8V13.2Z"
        fill={palette.secondaryFill}
        opacity={variant === 'mono' ? 0.8 : 1}
      />
      <rect
        x="19.0"
        y="21.0"
        width="4.9"
        height="4.9"
        rx="1.2"
        transform="rotate(45 21.45 23.45)"
        fill={palette.sparkFill}
        opacity={variant === 'mono' ? 0.65 : 1}
      />
    </svg>
  );
}

/**
 * Horizontal TeamForge lockup combining the geometric Forged TF emblem with Haskoy typography.
 */
export function TeamForgeLogo({
  variant = 'badge',
  size = 'md',
  tagline,
  className,
}: TeamForgeLogoProps) {
  const markSize: BrandMarkSize = size === 'sm' ? 'sm' : size === 'lg' ? 'lg' : 'md';
  const textColor = variant === 'inverse' ? 'text-white' : 'text-secondary';

  return (
    <span className={cn('inline-flex items-center gap-2.5 font-medium', textColor, className)}>
      <TeamForgeMark variant={variant} size={markSize} decorative />
      <span className="flex flex-col leading-none">
        <span className={cn('font-heading font-bold tracking-tight', WORDMARK_SIZE_CLASSES[size])}>
          {APP_CONFIG.APP_NAME}
        </span>
        {tagline ? (
          <span
            className={cn(
              'mt-0.5 text-[10px] font-semibold uppercase tracking-[0.08em]',
              variant === 'inverse' ? 'text-white/70' : 'text-on-surface-muted',
            )}
          >
            {tagline}
          </span>
        ) : null}
      </span>
    </span>
  );
}
